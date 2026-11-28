import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { requireTenantPermission, permissionDeniedResponse } from '@/lib/permissions'
import { getShippingProvider } from '@/lib/shipping-providers'
import { parseOrderAddress } from '@/lib/order-address'
import { notifyOrder } from '@/lib/notify'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req)
    await requireTenantPermission('orders')
    const tenant = await getTenantContext()
    if (!tenant) return NextResponse.json({ error: 'Mağaza yok' }, { status: 404 })
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const carrier = String(body.carrier || 'yurtici')
    const order = await prisma.order.findFirst({
      where: { id, tenantId: tenant.id },
      include: { items: true },
    })
    if (!order) return NextResponse.json({ error: 'Sipariş yok' }, { status: 404 })
    const address = parseOrderAddress(order.shippingAddress)
    const provider = getShippingProvider(carrier, body.credentials || {})
    const shipment = await provider.createShipment({
      orderId: order.id,
      recipientName: order.customerName,
      recipientPhone: order.customerPhone || '',
      address: {
        addressLine1: address?.line1 || '',
        addressLine2: address?.line2,
        il: address?.city || '',
        ilce: address?.district || '',
        postalCode: address?.postalCode || '',
      },
      items: order.items.map((item) => ({ name: item.productName, quantity: item.quantity })),
    })
    if (!shipment.success || !shipment.trackingNumber) {
      return NextResponse.json({ error: shipment.errorMessage || 'Etiket oluşturulamadı' }, { status: 400 })
    }
    await prisma.shipment.create({
      data: {
        orderId: order.id,
        carrier,
        trackingNumber: shipment.trackingNumber,
        labelUrl: shipment.labelUrl,
        status: 'SHIPPED',
        shippedAt: new Date(),
      },
    })
    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'SHIPPED' },
    })
    await notifyOrder(tenant.id, {
      to: order.customerEmail,
      subject: `Kargonuz yola çıktı ${order.orderNumber}`,
      body: `Takip no: ${shipment.trackingNumber} (${carrier})`,
    })
    return NextResponse.json({ success: true, trackingNumber: shipment.trackingNumber, labelUrl: shipment.labelUrl })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
