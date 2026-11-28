import prisma from '@/lib/db'
import { notifyOrder } from '@/lib/notify'
import { releaseStock } from '@/lib/stock'

export async function markOrderPaid(opts: {
  orderId?: string
  orderNumber?: string
  tenantId?: string
  provider: string
  transactionId: string
  raw: unknown
}) {
  const order = await prisma.order.findFirst({
    where: {
      ...(opts.orderId ? { id: opts.orderId } : {}),
      ...(opts.orderNumber ? { orderNumber: opts.orderNumber } : {}),
      ...(opts.tenantId ? { tenantId: opts.tenantId } : {}),
    },
    include: { items: true },
  })
  if (!order) return { ok: false as const, error: 'Sipariş bulunamadı' }
  if (order.paymentStatus === 'PAID') return { ok: true as const, order, already: true }

  const updated = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id: order.id } })
    if (!current || current.paymentStatus === 'PAID') return current
    const next = await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        status: current.status === 'PENDING' ? 'CONFIRMED' : current.status,
      },
    })
    await tx.payment.updateMany({
      where: { orderId: order.id, status: 'PENDING' },
      data: {
        status: 'PAID',
        providerTransactionId: opts.transactionId,
        providerResponse: JSON.stringify(opts.raw).slice(0, 8000),
      },
    })
    await tx.orderStatusHistory.create({
      data: { orderId: order.id, status: next.status, note: `${opts.provider} ödeme doğrulandı` },
    })
    return next
  })

  await notifyOrder(order.tenantId, {
    to: order.customerEmail,
    subject: `Sipariş onaylandı ${order.orderNumber}`,
    body: `${order.orderNumber} ödemesi alındı. Toplam: ${order.total} TL`,
  })
  return { ok: true as const, order: updated, already: false }
}

export async function markOrderPaymentFailed(opts: {
  orderId?: string
  orderNumber?: string
  provider: string
  raw: unknown
}) {
  const order = await prisma.order.findFirst({
    where: {
      ...(opts.orderId ? { id: opts.orderId } : {}),
      ...(opts.orderNumber ? { orderNumber: opts.orderNumber } : {}),
    },
  })
  if (!order || order.paymentStatus === 'PAID') return
  await prisma.order.update({
    where: { id: order.id },
    data: { paymentStatus: 'FAILED' },
  })
  await prisma.payment.updateMany({
    where: { orderId: order.id, status: 'PENDING' },
    data: {
      status: 'FAILED',
      providerResponse: JSON.stringify(opts.raw).slice(0, 8000),
    },
  })
}

export async function cancelAndRelease(orderId: string, note: string) {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } })
    if (!order || order.status === 'CANCELLED' || order.status === 'REFUNDED') return
    if (order.stockReserved) {
      await releaseStock(
        tx,
        order.tenantId,
        order.id,
        order.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        }))
      )
    }
    await tx.order.update({
      where: { id: order.id },
      data: { status: 'CANCELLED', stockReserved: false },
    })
    await tx.orderStatusHistory.create({
      data: { orderId: order.id, status: 'CANCELLED', note },
    })
  })
}
