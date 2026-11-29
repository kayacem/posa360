import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { permissionDeniedResponse, requireTenantPermission } from '@/lib/permissions'

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  let ctx
  try {
    ctx = await requireTenantPermission('orders')
  } catch (error) {
    return permissionDeniedResponse(error)
  }
  try {
    const tenantContext = await getTenantContext()
    if (!tenantContext || tenantContext.id !== ctx.tenantId) {
      return NextResponse.json({ error: 'Tenant bulunamadı' }, { status: 404 })
    }

    const body = await req.json()
    const { action } = body
    const ret = await prisma.return.findFirst({
      where: { id: (await context.params).id, tenantId: tenantContext.id },
      include: { returnItems: { include: { orderItem: true } } },
    })

    if (!ret) return NextResponse.json({ error: 'İade bulunamadı' }, { status: 404 })

    if (action === 'approve') {
      await prisma.return.update({
        where: { id: (await context.params).id },
        data: { status: 'APPROVED', approvedAt: new Date() },
      })
    } else if (action === 'reject') {
      await prisma.return.update({
        where: { id: (await context.params).id },
        data: { status: 'REJECTED' },
      })
    } else if (action === 'received') {
      await prisma.return.update({
        where: { id: (await context.params).id },
        data: { status: 'RECEIVED' },
      })
      const { defaultWarehouse, postMovement } = await import('@/lib/stock')
      const warehouse = await defaultWarehouse(tenantContext.id)
      for (const item of ret.returnItems) {
        if (warehouse) {
          await postMovement({
            tenantId: tenantContext.id,
            productId: item.orderItem.productId,
            warehouseId: warehouse.id,
            quantity: item.quantity,
            kind: body.restock === false || body.damaged ? 'WASTE' : 'CUSTOMER_RETURN',
            note: body.damaged ? 'İade hasarlı — stoğa girmez' : 'Müşteri iadesi',
            documentNo: ret.returnNumber,
            orderId: ret.orderId,
          })
        }
      }
    } else if (action === 'refund') {
      await prisma.return.update({
        where: { id: (await context.params).id },
        data: { status: 'REFUNDED', refundedAt: new Date() },
      })
      await prisma.order.update({
        where: { id: ret.orderId },
        data: { status: 'REFUNDED' },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
