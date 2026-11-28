import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { nextDoc, postMovement } from '@/lib/stock'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const body = await req.json()
    if (body.action === 'create') {
      const transfer = await prisma.stockTransfer.create({
        data: {
          tenantId: ctx.tenantId,
          fromWarehouseId: body.fromWarehouseId,
          toWarehouseId: body.toWarehouseId,
          documentNo: nextDoc('TRF'),
          note: body.note || '',
          userId: ctx.userId,
          status: 'DRAFT',
          lines: {
            create: (body.lines || []).map((line: { productId: string; variantId?: string; quantity: number }) => ({
              productId: line.productId,
              variantId: line.variantId,
              quantity: Number(line.quantity),
            })),
          },
        },
      })
      return NextResponse.json({ success: true, transfer })
    }
    const transfer = await prisma.stockTransfer.findFirst({
      where: { id: body.id, tenantId: ctx.tenantId },
      include: { lines: true },
    })
    if (!transfer) return NextResponse.json({ error: 'Transfer yok' }, { status: 404 })
    if (body.action === 'ship') {
      for (const line of transfer.lines) {
        await postMovement({
          tenantId: ctx.tenantId,
          productId: line.productId,
          variantId: line.variantId,
          warehouseId: transfer.fromWarehouseId,
          toWarehouseId: transfer.toWarehouseId,
          quantity: line.quantity,
          kind: 'TRANSFER_OUT',
          documentNo: transfer.documentNo,
          userId: ctx.userId,
        })
      }
      await prisma.stockTransfer.update({ where: { id: transfer.id }, data: { status: 'IN_TRANSIT' } })
    }
    if (body.action === 'receive') {
      for (const line of transfer.lines) {
        await postMovement({
          tenantId: ctx.tenantId,
          productId: line.productId,
          variantId: line.variantId,
          warehouseId: transfer.toWarehouseId,
          quantity: line.quantity,
          kind: 'TRANSFER_IN',
          documentNo: transfer.documentNo,
          userId: ctx.userId,
        })
      }
      await prisma.stockTransfer.update({ where: { id: transfer.id }, data: { status: 'RECEIVED' } })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
