import { createHash } from 'crypto'
import prisma from '@/lib/db'
import { ensureAccounting, postFromMapping } from '@/lib/accounting'
import { defaultWarehouse, postMovement } from '@/lib/stock'

export type AdisyonLinkInfo = {
  adisyonTenantId: number
  adisyonBranchId: number
  adisyonUserId: number
  adisyonSlug: string
  adminPin: string
  adminPhone: string
  publicUrl: string
  qrMenuUrl: string
  apiUrl: string
}

const tokenCache = new Map<string, { token: string; exp: number }>()

function apiBase() {
  return (process.env.ADISYON_API_URL || 'http://127.0.0.1:4000').replace(/\/$/, '')
}

function publicBase() {
  return (process.env.ADISYON_PUBLIC_URL || 'https://posaadisyon.com').replace(/\/$/, '')
}

function sixPin() {
  return String(100000 + Math.floor(Math.random() * 900000))
}

function phoneFromTenant(tenantId: string, attempt = 0) {
  const digest = createHash('sha256').update(`${tenantId}:${attempt}`).digest()
  let digits = ''
  for (const b of digest) digits += String(b % 10)
  return `5${digits.slice(0, 9)}`
}

export async function adisyonRequest(
  token: string,
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const url = `${apiBase()}/api${path.startsWith('/') ? path : `/${path}`}`
  const headers = new Headers(init.headers)
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const res = await fetch(url, { ...init, headers })
  const text = await res.text()
  let body: unknown = text
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = { message: text || res.statusText }
  }
  return { ok: res.ok, status: res.status, body }
}

export function nestErrorMessage(body: unknown) {
  if (!body) return 'Adisyon isteği başarısız'
  if (typeof body === 'string') return body
  if (typeof body === 'object') {
    const rec = body as { message?: unknown; error?: unknown }
    if (typeof rec.message === 'string') return rec.message
    if (Array.isArray(rec.message)) return String(rec.message[0] || 'Adisyon isteği başarısız')
    if (typeof rec.error === 'string') return rec.error
  }
  return 'Adisyon isteği başarısız'
}

type AuthResult = {
  accessToken?: string
  user?: {
    id: number
    name?: string
    role?: string
    tenantId?: number | null
    branchId?: number | null
    tenant?: { id: number; name: string; slug: string } | null
  }
}

async function registerTenant(tenant: {
  id: string
  name: string
  slug: string
  contactPerson: string | null
}) {
  const pin = sixPin()
  let lastError = 'Kayıt başarısız'
  for (let attempt = 0; attempt < 8; attempt++) {
    const phone = phoneFromTenant(tenant.id, attempt)
    const restaurantName = attempt === 0 ? `P360 ${tenant.name}`.slice(0, 80) : `P360 ${tenant.slug} ${attempt}`
    const result = await adisyonRequest('', '/auth/demo-register', {
      method: 'POST',
      body: JSON.stringify({
        ownerName: (tenant.contactPerson || tenant.name).slice(0, 80),
        restaurantName,
        phone,
        pin,
      }),
    })
    if (result.ok) {
      const body = result.body as AuthResult
      const user = body.user
      if (!user?.id || !user.tenantId || !body.accessToken) throw new Error('Adisyon kayıt yanıtı eksik')
      return {
        accessToken: body.accessToken,
        adisyonTenantId: user.tenantId,
        adisyonBranchId: user.branchId || 0,
        adisyonUserId: user.id,
        adisyonSlug: user.tenant?.slug || tenant.slug,
        adminPin: pin,
        adminPhone: phone,
      }
    }
    lastError = nestErrorMessage(result.body)
    if (!/telefon|hesap var|Conflict|alınmış/i.test(lastError) && result.status !== 409) {
      throw new Error(lastError)
    }
  }
  throw new Error(lastError)
}

async function loginWithPin(phone: string, pin: string) {
  const result = await adisyonRequest('', '/auth/mobile', {
    method: 'POST',
    body: JSON.stringify({ phone, pin }),
  })
  if (!result.ok) throw new Error(nestErrorMessage(result.body))
  const body = result.body as AuthResult
  if (!body.accessToken) throw new Error('Adisyon token yok')
  return body.accessToken
}

async function extraTables(token: string, branchId: number) {
  const current = await adisyonRequest(token, '/tables')
  const list = Array.isArray(current.body) ? current.body : []
  if (list.length >= 8 || !branchId) return
  const extras = [
    { name: 'Masa 5', zone: 'Salon' },
    { name: 'Masa 6', zone: 'Salon' },
    { name: 'Masa 1', zone: 'Bahçe' },
    { name: 'Masa 2', zone: 'Bahçe' },
  ]
  for (const row of extras) {
    await adisyonRequest(token, '/tables', {
      method: 'POST',
      body: JSON.stringify({ branchId, ...row }),
    })
  }
}

export async function ensureAdisyon(tenantId: string): Promise<AdisyonLinkInfo> {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } })
  if (!tenant) throw new Error('Mağaza yok')

  let link = await prisma.adisyonLink.findUnique({ where: { tenantId } })
  let token = ''

  if (!link) {
    const created = await registerTenant(tenant)
    token = created.accessToken
    if (!created.adisyonBranchId) {
      const branches = await adisyonRequest(token, '/panel/branches')
      const first = Array.isArray(branches.body) ? (branches.body[0] as { id?: number }) : null
      created.adisyonBranchId = Number(first?.id || 0)
    }
    link = await prisma.adisyonLink.create({
      data: {
        tenantId,
        adisyonTenantId: created.adisyonTenantId,
        adisyonBranchId: created.adisyonBranchId,
        adisyonUserId: created.adisyonUserId,
        adisyonSlug: created.adisyonSlug,
        adminPin: created.adminPin,
        adminPhone: created.adminPhone,
      },
    })
    tokenCache.set(tenantId, { token, exp: Date.now() + 7 * 3600 * 1000 })
    await extraTables(token, created.adisyonBranchId)
  }

  const publicUrl = publicBase()
  const info: AdisyonLinkInfo = {
    adisyonTenantId: link.adisyonTenantId,
    adisyonBranchId: link.adisyonBranchId,
    adisyonUserId: link.adisyonUserId,
    adisyonSlug: link.adisyonSlug,
    adminPin: link.adminPin,
    adminPhone: link.adminPhone,
    publicUrl,
    qrMenuUrl: `${publicUrl}/${link.adisyonSlug}/qrmenu`,
    apiUrl: apiBase(),
  }

  try {
    const bearer = token || (await tokenForTenant(tenantId))
    const cats = await adisyonRequest(bearer, '/menu/categories')
    const list = Array.isArray(cats.body) ? cats.body : []
    const itemCount = list.reduce((n: number, c: { menuItems?: unknown[] }) => n + (c.menuItems?.length || 0), 0)
    if (itemCount <= 2) await syncMenuFromCatalog(tenantId, bearer)
  } catch {
    /* menü boş kalsa da salon açılsın */
  }

  return info
}

export async function tokenForTenant(tenantId: string) {
  const cached = tokenCache.get(tenantId)
  if (cached && cached.exp > Date.now() + 60_000) return cached.token
  let link = await prisma.adisyonLink.findUnique({ where: { tenantId } })
  if (!link) {
    await ensureAdisyon(tenantId)
    link = await prisma.adisyonLink.findUnique({ where: { tenantId } })
  }
  if (!link?.adminPhone || !link.adminPin) throw new Error('Adisyon girişi eksik')
  const token = await loginWithPin(link.adminPhone, link.adminPin)
  tokenCache.set(tenantId, { token, exp: Date.now() + 7 * 3600 * 1000 })
  return token
}

export async function syncMenuFromCatalog(tenantId: string, token?: string) {
  const link = await prisma.adisyonLink.findUnique({ where: { tenantId } })
  if (!link) throw new Error('Adisyon bağlı değil')
  const bearer = token || (await tokenForTenant(tenantId))
  const products = await prisma.product.findMany({
    where: { tenantId, isActive: true },
    include: {
      images: { orderBy: { sortOrder: 'asc' }, take: 1 },
      categories: { include: { category: true } },
    },
    orderBy: { name: 'asc' },
    take: 80,
  })

  const existing = await adisyonRequest(bearer, '/menu/categories')
  const cats = Array.isArray(existing.body)
    ? (existing.body as Array<{ id: number; name: string; menuItems?: Array<{ sku?: string | null; name: string }> }>)
    : []
  const catByName = new Map(cats.map((c) => [c.name.toLocaleLowerCase('tr-TR'), c]))
  const skuSet = new Set(cats.flatMap((c) => (c.menuItems || []).map((i) => String(i.sku || ''))))

  async function categoryId(name: string) {
    const key = name.toLocaleLowerCase('tr-TR')
    const hit = catByName.get(key)
    if (hit) return hit.id
    const created = await adisyonRequest(bearer, '/menu/categories', {
      method: 'POST',
      body: JSON.stringify({ name, sortOrder: catByName.size + 1 }),
    })
    const row = created.body as { id?: number }
    if (!created.ok || !row?.id) return null
    catByName.set(key, { id: row.id, name, menuItems: [] })
    return row.id
  }

  if (products.length === 0) return { synced: 0 }

  let synced = 0
  for (const product of products) {
    const sku = `p360:${product.id}`
    if (skuSet.has(sku)) continue
    const catName = product.categories[0]?.category?.name || 'Menü'
    const categoryIdValue = await categoryId(catName)
    if (!categoryIdValue) continue
    const created = await adisyonRequest(bearer, '/menu/items', {
      method: 'POST',
      body: JSON.stringify({
        categoryId: categoryIdValue,
        name: product.name,
        description: product.shortDesc || product.description || undefined,
        price: product.price,
        costPrice: product.costPrice ?? undefined,
        taxRate: Math.round((product.vatRate || 0.1) * 10000) / 100,
        sku,
        barcode: product.barcode || undefined,
        unit: product.salesUnit || 'adet',
        imageUrl: product.images[0]?.url || undefined,
        isAvailable: product.isActive,
      }),
    })
    if (created.ok) {
      skuSet.add(sku)
      synced += 1
    }
  }
  return { synced }
}

function lineTotal(item: { quantity?: number; unitPrice?: number | string; total?: number | string }) {
  if (item.total != null) return Number(item.total)
  return Number(item.quantity || 0) * Number(item.unitPrice || 0)
}

export async function postAdisyonCloseToBackoffice(
  tenantId: string,
  userId: string | undefined,
  order: {
    id: number
    items?: Array<{
      quantity?: number
      unitPrice?: number | string
      total?: number | string
      menuItem?: { sku?: string | null; name?: string; costPrice?: number | string; taxRate?: number | string }
    }>
    payments?: Array<{ amount?: number | string; method?: string }>
    discountAmount?: number | string
    table?: { name?: string }
  }
) {
  const items = order.items || []
  const gross = items.reduce((s, i) => s + lineTotal(i), 0)
  const discount = Number(order.discountAmount || 0)
  const total = Math.max(0, Math.round((gross - discount) * 100) / 100)
  if (total <= 0 && items.length === 0) return

  const vatGuess = items.reduce((s, i) => {
    const line = lineTotal(i)
    const rate = Number(i.menuItem?.taxRate ?? 10) / 100
    return s + line - line / (1 + (rate || 0.1))
  }, 0)
  const vat = Math.round(vatGuess * 100) / 100
  const net = Math.round((total - vat) * 100) / 100
  const sourceId = `adisyon-${order.id}`

  try {
    await ensureAccounting(tenantId)
    await postFromMapping(tenantId, 'SALE_INVOICE', net, vat, {
      description: `Adisyon #${order.id} ${order.table?.name || ''}`.trim(),
      source: 'ADISYON',
      sourceId,
      userId,
    })
    await postFromMapping(tenantId, 'COLLECTION', total, 0, {
      description: `Adisyon tahsilat #${order.id}`,
      source: 'ADISYON',
      sourceId: `${sourceId}-pay`,
      userId,
    })
  } catch {
    /* muhasebe yoksa adisyon yine kapansın */
  }

  try {
    const warehouse = await defaultWarehouse(tenantId)
    if (!warehouse) return
    for (const item of items) {
      const sku = item.menuItem?.sku || ''
      const productId = sku.startsWith('p360:') ? sku.slice(5) : null
      const product = productId
        ? await prisma.product.findFirst({ where: { id: productId, tenantId } })
        : await prisma.product.findFirst({
            where: { tenantId, name: item.menuItem?.name || '', isActive: true },
          })
      if (!product?.trackInventory) continue
      const qty = Number(item.quantity || 0)
      if (qty <= 0) continue
      await postMovement({
        tenantId,
        productId: product.id,
        warehouseId: warehouse.id,
        quantity: qty,
        kind: 'SALE',
        note: `Adisyon #${order.id}`,
        documentNo: sourceId,
        userId,
        unitCost: product.costPrice ?? undefined,
      })
    }
  } catch {
    /* stok yoksa adisyon yine kapansın */
  }
}
