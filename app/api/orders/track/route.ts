import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  const tenant = await getTenantContext()
  if (!tenant) return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
  const orderNumber = req.nextUrl.searchParams.get('orderNumber') || ''
  const email = (req.nextUrl.searchParams.get('email') || '').toLowerCase()
  if (!orderNumber || !email) return NextResponse.json({ error: 'Sipariş no ve e-posta gerekli' }, { status: 400 })
  const order = await prisma.order.findFirst({
    where: { tenantId: tenant.id, orderNumber, customerEmail: email },
    include: {
      items: true,
      shipments: true,
      payments: true,
      returns: true,
    },
  })
  if (!order) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    total: order.total,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      name: item.productName,
      variant: item.variantName,
      quantity: item.quantity,
      price: item.price,
    })),
    shipments: order.shipments.map((row) => ({
      carrier: row.carrier,
      trackingNumber: row.trackingNumber,
      status: row.status,
    })),
    returns: order.returns.map((row) => ({
      returnNumber: row.returnNumber,
      status: row.status,
    })),
  })
}
