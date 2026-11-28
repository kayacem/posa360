import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { requireTenantPermission, permissionDeniedResponse } from '@/lib/permissions'
import { cancelAndRelease } from '@/lib/payments/fulfill'
import { releaseStock, shipReserved } from '@/lib/stock'
import { postSaleFromOrder } from '@/lib/accounting'
import { notifyOrder } from '@/lib/notify'

const ALLOWED: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'PREPARING', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: ['REFUNDED'],
  CANCELLED: [],
  REFUNDED: [],
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireTenantPermission('orders')
    const tenantContext = await getTenantContext()
    if (!tenantContext) {
      return NextResponse.json({ error: 'Tenant bulunamadı' }, { status: 404 })
    }

    const { status, carrier } = await req.json()
    const id = (await context.params).id

    const order = await prisma.order.findFirst({
      where: { id, tenantId: tenantContext.id },
      include: { items: true, shipments: true },
    })

    if (!order) {
      return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
    }

    if (!(ALLOWED[order.status] || []).includes(status)) {
      return NextResponse.json({ error: 'Bu geçişe izin yok' }, { status: 400 })
    }

    if (status === 'CANCELLED' || status === 'REFUNDED') {
      if (status === 'CANCELLED') {
        await cancelAndRelease(order.id, 'Panel iptali')
      } else {
        await prisma.$transaction(async (tx) => {
          if (order.stockReserved) {
            await releaseStock(
              tx,
              order.tenantId,
              order.id,
              order.items.map((item) => ({ productId: item.productId, quantity: item.quantity }))
            )
          }
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'REFUNDED', paymentStatus: 'REFUNDED', stockReserved: false },
          })
          await tx.orderStatusHistory.create({
            data: { orderId: order.id, status: 'REFUNDED', note: 'İade tamamlandı' },
          })
        })
      }
      return NextResponse.json({ success: true })
    }

    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: { status },
    })
    await prisma.orderStatusHistory.create({
      data: { orderId: order.id, status, note: 'Panel' },
    })

    if (status === 'SHIPPED') {
      await prisma.$transaction(async (tx) => {
        await shipReserved(
          tx,
          order.tenantId,
          order.id,
          order.items.map((item) => ({ productId: item.productId, quantity: item.quantity }))
        )
      })
      await postSaleFromOrder(
        order.tenantId,
        {
          id: order.id,
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerEmail: order.customerEmail,
          subtotal: order.subtotal,
          taxAmount: order.taxAmount,
          items: order.items.map((item) => ({ productId: item.productId, quantity: item.quantity, total: item.total })),
        }
      ).catch((err) => console.error('acc sale', err))
    }

    if (status === 'SHIPPED' && order.shipments.length === 0) {
      await prisma.shipment.create({
        data: {
          orderId: order.id,
          carrier: carrier || 'yurtici',
          trackingNumber: `TRK${Date.now()}`,
          status: 'IN_TRANSIT',
          shippedAt: new Date(),
        },
      })
      await notifyOrder(tenantContext.id, {
        to: order.customerEmail,
        subject: `Kargonuz yola çıktı ${order.orderNumber}`,
        body: 'Siparişiniz kargoya verildi.',
      })
    }

    return NextResponse.json({ success: true, order: updatedOrder })
  } catch (error: unknown) {
    if (error instanceof Error && (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN')) {
      return permissionDeniedResponse(error)
    }
    console.error('Order status update error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Durum güncellenemedi' },
      { status: 500 }
    )
  }
}
