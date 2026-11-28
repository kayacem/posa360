import { NextRequest, NextResponse } from 'next/server'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireStock('warehouse')
    const lot = req.nextUrl.searchParams.get('lot') || ''
    const serial = req.nextUrl.searchParams.get('serial') || ''
    if (serial) {
      const row = await prisma.stockSerial.findFirst({
        where: { tenantId: ctx.tenantId, serial },
        include: { product: true },
      })
      return NextResponse.json({ serial: row })
    }
    const lots = await prisma.stockLot.findMany({
      where: { tenantId: ctx.tenantId, lotCode: lot },
      include: { product: true, warehouse: true },
    })
    const orders = await prisma.orderItem.findMany({
      where: {
        productId: { in: lots.map((l) => l.productId) },
        order: { tenantId: ctx.tenantId },
      },
      include: { order: { select: { orderNumber: true, customerEmail: true, customerName: true, createdAt: true, status: true } } },
      take: 200,
    })
    return NextResponse.json({ lots, soldTo: orders.map((i) => i.order) })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
