import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { postMovement, toBaseQty, type MoveKind } from '@/lib/stock'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const body = await req.json()
    if (ctx.warehouseIds.length && body.warehouseId && !ctx.warehouseIds.includes(body.warehouseId)) {
      return NextResponse.json({ error: 'Bu depoya yetkiniz yok' }, { status: 403 })
    }
    const product = await prisma.product.findFirst({ where: { id: body.productId, tenantId: ctx.tenantId } })
    if (!product) return NextResponse.json({ error: 'Ürün yok' }, { status: 404 })
    const qty = toBaseQty(Number(body.quantity), String(body.unit || product.unit), product)
    const movement = await postMovement({
      tenantId: ctx.tenantId,
      productId: body.productId,
      variantId: body.variantId,
      warehouseId: body.warehouseId,
      toWarehouseId: body.toWarehouseId,
      quantity: qty,
      kind: body.kind as MoveKind,
      note: body.note,
      documentNo: body.documentNo,
      userId: ctx.userId,
      unitCost: Number(body.unitCost) || product.costPrice || 0,
      extraCost: Number(body.extraCost) || 0,
      fxRate: Number(body.fxRate) || 1,
      lotCode: body.lotCode,
      expiryDate: body.expiryDate ? new Date(body.expiryDate) : null,
      serial: body.serial,
    })
    await prisma.auditLog.create({
      data: {
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        action: 'STOCK_MOVE',
        entity: 'StockMovement',
        entityId: movement.id,
        changes: JSON.stringify({ kind: body.kind, qty }),
      },
    })
    return NextResponse.json({ success: true, movement })
  } catch (error) {
    if (error instanceof Error && (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN')) {
      return permissionDeniedResponse(error)
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Hareket kaydedilemedi' }, { status: 400 })
  }
}
