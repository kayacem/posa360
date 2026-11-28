import { NextRequest, NextResponse } from 'next/server'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireStock('warehouse')
    const q = req.nextUrl.searchParams.get('q')?.trim() || ''
    if (!q) return NextResponse.json({ items: [] })
    const barcode = await prisma.productBarcode.findFirst({
      where: { tenantId: ctx.tenantId, code: q },
    })
    const products = await prisma.product.findMany({
      where: {
        tenantId: ctx.tenantId,
        OR: [
          { sku: { equals: q, mode: 'insensitive' } },
          { barcode: q },
          { name: { contains: q, mode: 'insensitive' } },
          ...(barcode ? [{ id: barcode.productId }] : []),
        ],
      },
      include: { stockBalances: true, variants: true, barcodes: true },
      take: 20,
    })
    return NextResponse.json({
      items: products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        unit: p.unit,
        onHand: p.stockBalances.reduce((s, b) => s + b.onHand, 0),
        reserved: p.stockBalances.reduce((s, b) => s + b.reserved, 0),
        inbound: p.stockBalances.reduce((s, b) => s + b.inbound, 0),
        available: p.stockBalances.reduce((s, b) => s + b.onHand - b.reserved, 0),
        variants: p.variants,
        barcodes: p.barcodes,
      })),
    })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
