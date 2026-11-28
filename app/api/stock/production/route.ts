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
    if (body.action === 'bom') {
      await prisma.bom.upsert({
        where: { productId: body.productId },
        update: { wasteRate: Number(body.wasteRate) || 0 },
        create: { tenantId: ctx.tenantId, productId: body.productId, wasteRate: Number(body.wasteRate) || 0 },
      })
      const bom = await prisma.bom.findUnique({ where: { productId: body.productId } })
      if (!bom) throw new Error('Reçete yok')
      await prisma.bomLine.deleteMany({ where: { bomId: bom.id } })
      for (const line of body.lines || []) {
        await prisma.bomLine.create({
          data: { bomId: bom.id, componentId: line.componentId, quantity: Number(line.quantity) },
        })
      }
      return NextResponse.json({ success: true })
    }
    if (body.action === 'bundle') {
      await prisma.bundleItem.deleteMany({ where: { productId: body.productId } })
      for (const line of body.lines || []) {
        await prisma.bundleItem.create({
          data: { productId: body.productId, componentId: line.componentId, quantity: Number(line.quantity) || 1 },
        })
      }
      return NextResponse.json({ success: true })
    }
    if (body.action === 'produce') {
      const bom = await prisma.bom.findUnique({
        where: { productId: body.productId },
        include: { lines: true, product: true },
      })
      if (!bom) return NextResponse.json({ error: 'Reçete yok' }, { status: 400 })
      const qty = Number(body.qty) || 1
      const order = await prisma.productionOrder.create({
        data: {
          tenantId: ctx.tenantId,
          productId: body.productId,
          warehouseId: body.warehouseId,
          qty,
          produced: qty,
          status: 'DONE',
          documentNo: nextDoc('MO'),
        },
      })
      for (const line of bom.lines) {
        const need = Math.ceil(line.quantity * qty * (1 + (bom.wasteRate || 0)))
        await postMovement({
          tenantId: ctx.tenantId,
          productId: line.componentId,
          warehouseId: body.warehouseId,
          quantity: need,
          kind: 'CONSUMPTION',
          documentNo: order.documentNo,
          note: `Üretim ${bom.product.name}`,
          userId: ctx.userId,
        })
      }
      await postMovement({
        tenantId: ctx.tenantId,
        productId: body.productId,
        warehouseId: body.warehouseId,
        quantity: qty,
        kind: 'PRODUCTION_IN',
        documentNo: order.documentNo,
        userId: ctx.userId,
        unitCost: Number(body.unitCost) || 0,
      })
      return NextResponse.json({ success: true, order })
    }
    return NextResponse.json({ error: 'Bilinmeyen işlem' }, { status: 400 })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
