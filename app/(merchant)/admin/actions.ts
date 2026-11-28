'use server'

import { revalidatePath } from 'next/cache'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { isRecordKind } from '@/lib/admin-modules'

async function tenantId() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return null
  return tenant.id
}

function slugify(value: string) {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', İ: 'i', Ö: 'o', Ş: 's', Ü: 'u' }
  const folded = value.replace(/[çğıöşüÇĞİÖŞÜ]/g, (ch) => map[ch] || ch)
  const slug = folded.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return slug || 'kayit'
}

export async function createMerchantRecord(formData: FormData) {
  const id = await tenantId()
  const kind = String(formData.get('kind') || '')
  const title = String(formData.get('title') || '').trim()
  if (!id || !isRecordKind(kind) || !title) return
  const detail = String(formData.get('detail') || '').trim()
  const raw = String(formData.get('amount') || '').trim()
  const amount = raw === '' ? null : Number(raw.replace(',', '.'))
  await prisma.merchantRecord.create({
    data: {
      tenantId: id,
      kind,
      title,
      detail,
      amount: amount != null && Number.isFinite(amount) ? amount : null,
    },
  })
  revalidatePath(`/admin/m/${kind}`)
}

export async function updateProductStock(formData: FormData) {
  const id = await tenantId()
  const productId = String(formData.get('productId') || '')
  const stock = Number(formData.get('stock'))
  if (!id || !productId || !Number.isFinite(stock)) return
  const product = await prisma.product.findFirst({ where: { id: productId, tenantId: id } })
  if (!product) return
  const diff = Math.round(stock) - product.stock
  if (diff === 0) return
  const { defaultWarehouse, postMovement } = await import('@/lib/stock')
  const warehouse = await defaultWarehouse(id)
  if (!warehouse) return
  await postMovement({
    tenantId: id,
    productId,
    warehouseId: warehouse.id,
    quantity: Math.abs(diff),
    kind: diff > 0 ? 'COUNT_PLUS' : 'COUNT_MINUS',
    note: 'Panel stok düzeltmesi (sayım hareketi)',
    documentNo: `ADJ-${productId.slice(-6)}`,
  })
  revalidatePath('/admin/stock')
}

export async function updateProductPrice(formData: FormData) {
  const id = await tenantId()
  const productId = String(formData.get('productId') || '')
  const price = Number(String(formData.get('price') || '').replace(',', '.'))
  const compareRaw = String(formData.get('compareAtPrice') || '').trim()
  const compareAtPrice = compareRaw === '' ? null : Number(compareRaw.replace(',', '.'))
  if (!id || !productId || !Number.isFinite(price)) return
  await prisma.product.updateMany({
    where: { id: productId, tenantId: id },
    data: {
      price,
      compareAtPrice: compareAtPrice != null && Number.isFinite(compareAtPrice) ? compareAtPrice : null,
    },
  })
  revalidatePath('/admin/prices')
}

export async function createCategory(formData: FormData) {
  const id = await tenantId()
  const name = String(formData.get('name') || '').trim()
  if (!id || !name) return
  const base = slugify(name)
  const existing = await prisma.category.findFirst({ where: { tenantId: id, slug: base } })
  await prisma.category.create({
    data: { tenantId: id, name, slug: existing ? `${base}-${Date.now().toString(36)}` : base },
  })
  revalidatePath('/admin/categories')
}
