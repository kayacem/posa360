import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  const tenant = await getTenantContext()
  if (!tenant) return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
  const orderId = req.nextUrl.searchParams.get('orderId')
  const orderNumber = req.nextUrl.searchParams.get('orderNumber')
  if (!orderId || !orderNumber) return NextResponse.json({ error: 'Eksik' }, { status: 400 })
  const order = await prisma.order.findFirst({
    where: { id: orderId, orderNumber, tenantId: tenant.id },
    select: { paymentStatus: true, status: true, orderNumber: true },
  })
  if (!order) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
  return NextResponse.json(order)
}
