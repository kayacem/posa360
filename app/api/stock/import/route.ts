import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { productSearchText } from '@/lib/product-search'
import prisma from '@/lib/db'

function parseCsv(text: string) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase())
  return lines.slice(1).map((line) => {
    const values: string[] = []
    let cur = ''
    let q = false
    for (const ch of line) {
      if (ch === '"') q = !q
      else if (ch === ',' && !q) {
        values.push(cur.trim())
        cur = ''
      } else cur += ch
    }
    values.push(cur.trim())
    const row: Record<string, string> = {}
    headers.forEach((h, i) => {
      row[h] = (values[i] || '').replace(/^"|"$/g, '')
    })
    return row
  })
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('products')
    const { csv, mode } = await req.json()
    const rows = parseCsv(String(csv || ''))
    let updated = 0
    for (const row of rows) {
      const sku = row.sku || row.stokkodu
      if (!sku) continue
      const existing = await prisma.product.findFirst({ where: { tenantId: ctx.tenantId, sku } })
      const data = {
        name: row.name || row.ad || existing?.name || sku,
        price: row.price ? Number(row.price) : existing?.price || 0,
        costPrice: row.cost || row.alisfiyati ? Number(row.cost || row.alisfiyati) : existing?.costPrice,
        vatRate: row.kdv ? Number(row.kdv) : existing?.vatRate,
        unit: row.unit || row.birim || existing?.unit,
        minStock: row.min ? Number(row.min) : existing?.minStock,
        reorderPoint: row.reorder ? Number(row.reorder) : existing?.reorderPoint,
        barcode: row.barcode || existing?.barcode,
        isActive: row.active === '0' || row.active === 'hayir' ? false : true,
      }
      if (existing) {
        if (mode === 'price' && row.price) {
          await prisma.product.update({ where: { id: existing.id }, data: { price: Number(row.price) } })
        } else if (mode === 'category' && row.category) {
          const cat = await prisma.category.findFirst({
            where: { tenantId: ctx.tenantId, OR: [{ slug: row.category }, { name: row.category }] },
          })
          if (cat) {
            await prisma.productCategory.deleteMany({ where: { productId: existing.id } })
            await prisma.productCategory.create({ data: { productId: existing.id, categoryId: cat.id } })
          }
        } else {
          await prisma.product.update({
            where: { id: existing.id },
            data: { ...data, searchText: productSearchText({ name: data.name, sku, barcode: data.barcode }) },
          })
        }
        updated++
      } else {
        const slug = `${sku.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`
        await prisma.product.create({
          data: {
            tenantId: ctx.tenantId,
            name: data.name,
            slug,
            sku,
            barcode: data.barcode || null,
            price: data.price || 0,
            costPrice: data.costPrice || 0,
            stock: 0,
            unit: data.unit || 'adet',
            vatRate: data.vatRate || 0.2,
            minStock: data.minStock || 0,
            reorderPoint: data.reorderPoint || 0,
            isActive: data.isActive,
            searchText: productSearchText({ name: data.name, sku, barcode: data.barcode }),
          },
        })
        updated++
      }
    }
    return NextResponse.json({ success: true, updated })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
