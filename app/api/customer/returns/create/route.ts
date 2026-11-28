import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { generateReturnNumber } from '@/lib/utils'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const session = await auth()
    const tenant = await getTenantContext()
    if (!tenant) return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
    const body = await req.json()
    const order = await prisma.order.findFirst({
      where: {
        id: body.orderId,
        tenantId: tenant.id,
        ...(session?.user?.email ? { customerEmail: session.user.email } : { orderNumber: body.orderNumber }),
      },
      include: { items: true, returns: true },
    })
    if (!order) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
    if (!['DELIVERED', 'SHIPPED'].includes(order.status)) {
      return NextResponse.json({ error: 'Bu sipariş için iade açılamaz' }, { status: 400 })
    }
    const deliveredAt = order.updatedAt
    const days = (Date.now() - deliveredAt.getTime()) / 86400000
    if (days > 14 && order.status === 'DELIVERED') {
      return NextResponse.json({ error: '14 günlük cayma süresi doldu' }, { status: 400 })
    }
    const created = await prisma.return.create({
      data: {
        tenantId: tenant.id,
        orderId: order.id,
        returnNumber: generateReturnNumber(),
        reason: String(body.reason || 'changed_mind'),
        description: String(body.description || ''),
        images: body.photoUrl ? [String(body.photoUrl)] : [],
        returnItems: {
          create: order.items.map((item) => ({
            orderItemId: item.id,
            quantity: item.quantity,
            reason: body.reason,
          })),
        },
      },
    })
    return NextResponse.json({ success: true, returnNumber: created.returnNumber })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'İade talebi oluşturulamadı' }, { status: 500 })
  }
}
