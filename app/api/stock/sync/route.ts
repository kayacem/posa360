import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const connections = await prisma.marketplaceConnection.findMany({
      where: { tenantId: ctx.tenantId, isActive: true },
    })
    const balances = await prisma.stockBalance.findMany({
      where: { tenantId: ctx.tenantId },
      include: { product: true },
    })
    const payload = balances.map((b) => ({
      sku: b.product.sku,
      barcode: b.product.barcode,
      available: b.onHand - b.reserved,
      warehouse: b.warehouseId,
    }))
    const results = []
    for (const conn of connections) {
      await prisma.marketplaceConnection.update({
        where: { id: conn.id },
        data: { lastSyncAt: new Date() },
      })
      results.push({ channel: conn.channel, items: payload.length, status: 'queued' })
    }
    return NextResponse.json({ success: true, results, payloadCount: payload.length })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}

export async function GET(req: NextRequest) {
  const key = req.headers.get('x-api-key')
  const sku = req.nextUrl.searchParams.get('sku')
  if (!key) return NextResponse.json({ error: 'API key gerekli' }, { status: 401 })
  const conn = await prisma.marketplaceConnection.findFirst({
    where: { credentials: { contains: key }, isActive: true },
  })
  if (!conn) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  const product = sku
    ? await prisma.product.findFirst({
        where: { tenantId: conn.tenantId, sku },
        include: { stockBalances: true },
      })
    : null
  if (!product) return NextResponse.json({ error: 'Ürün yok' }, { status: 404 })
  const available = product.stockBalances.reduce((s, b) => s + b.onHand - b.reserved, 0)
  return NextResponse.json({ sku: product.sku, available, onHand: product.stockBalances.reduce((s, b) => s + b.onHand, 0) })
}
