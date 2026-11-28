import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { nextDoc, postMovement } from '@/lib/stock'
import prisma from '@/lib/db'

const FLOW: Record<string, string[]> = {
  DRAFT: ['APPROVED', 'CANCELLED'],
  APPROVED: ['SENT', 'CANCELLED'],
  SENT: ['PARTIAL', 'COMPLETED'],
  PARTIAL: ['COMPLETED'],
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const body = await req.json()
    if (body.action === 'create') {
      const po = await prisma.purchaseOrder.create({
        data: {
          tenantId: ctx.tenantId,
          supplierId: body.supplierId,
          warehouseId: body.warehouseId,
          documentNo: nextDoc('PO'),
          note: body.note || '',
          currency: body.currency || 'TRY',
          fxRate: Number(body.fxRate) || 1,
          extraCost: Number(body.extraCost) || 0,
          expectedAt: body.expectedAt ? new Date(body.expectedAt) : null,
          status: 'DRAFT',
          lines: {
            create: (body.lines || []).map((line: { productId: string; quantity: number; unitCost: number; variantId?: string }) => ({
              productId: line.productId,
              variantId: line.variantId,
              quantity: Number(line.quantity),
              unitCost: Number(line.unitCost) || 0,
            })),
          },
        },
        include: { lines: true },
      })
      return NextResponse.json({ success: true, purchase: po })
    }
    if (body.action === 'status') {
      const po = await prisma.purchaseOrder.findFirst({ where: { id: body.id, tenantId: ctx.tenantId } })
      if (!po) return NextResponse.json({ error: 'Sipariş yok' }, { status: 404 })
      if (!(FLOW[po.status] || []).includes(body.status)) {
        return NextResponse.json({ error: 'Bu geçişe izin yok' }, { status: 400 })
      }
      await prisma.purchaseOrder.update({ where: { id: po.id }, data: { status: body.status } })
      return NextResponse.json({ success: true })
    }
    if (body.action === 'receive') {
      const po = await prisma.purchaseOrder.findFirst({
        where: { id: body.id, tenantId: ctx.tenantId },
        include: { lines: true },
      })
      if (!po || !po.warehouseId) return NextResponse.json({ error: 'Sipariş/depo yok' }, { status: 404 })
      const extraShare = po.lines.reduce((s, l) => s + l.quantity, 0) || 1
      let anyPartial = false
      let allDone = true
      const receipt = await prisma.goodsReceipt.create({
        data: {
          tenantId: ctx.tenantId,
          purchaseId: po.id,
          warehouseId: po.warehouseId,
          documentNo: nextDoc('GR'),
          status: 'POSTED',
        },
      })
      for (const line of po.lines) {
        const rec = Number(body.received?.[line.id] ?? 0)
        const dmg = Number(body.damaged?.[line.id] ?? 0)
        const good = Math.max(0, rec - dmg)
        await prisma.goodsReceiptLine.create({
          data: {
            receiptId: receipt.id,
            productId: line.productId,
            orderedQty: line.quantity,
            receivedQty: rec,
            damagedQty: dmg,
            excessQty: Math.max(0, rec - (line.quantity - line.receivedQty)),
          },
        })
        if (good > 0) {
          await postMovement({
            tenantId: ctx.tenantId,
            productId: line.productId,
            variantId: line.variantId,
            warehouseId: po.warehouseId,
            quantity: good,
            kind: 'PURCHASE',
            documentNo: po.documentNo,
            userId: ctx.userId,
            unitCost: line.unitCost,
            extraCost: (po.extraCost * good) / extraShare,
            fxRate: po.fxRate,
            lotCode: body.lotCode,
            expiryDate: body.expiryDate ? new Date(body.expiryDate) : null,
            serial: body.serial,
          })
        }
        if (dmg > 0) {
          await postMovement({
            tenantId: ctx.tenantId,
            productId: line.productId,
            variantId: line.variantId,
            warehouseId: po.warehouseId,
            quantity: dmg,
            kind: 'WASTE',
            documentNo: po.documentNo,
            note: 'Mal kabul hasarlı',
            userId: ctx.userId,
          })
        }
        const newReceived = line.receivedQty + rec
        await prisma.purchaseOrderLine.update({ where: { id: line.id }, data: { receivedQty: newReceived } })
        if (newReceived < line.quantity) allDone = false
        if (newReceived > 0 && newReceived < line.quantity) anyPartial = true
        await prisma.supplierProduct.upsert({
          where: { supplierId_productId: { supplierId: po.supplierId, productId: line.productId } },
          update: { lastPrice: line.unitCost },
          create: { supplierId: po.supplierId, productId: line.productId, lastPrice: line.unitCost, currency: po.currency },
        })
      }
      await prisma.purchaseOrder.update({
        where: { id: po.id },
        data: { status: allDone ? 'COMPLETED' : anyPartial ? 'PARTIAL' : po.status },
      })
      return NextResponse.json({ success: true })
    }
    if (body.action === 'reorder-drafts') {
      const products = await prisma.product.findMany({
        where: { tenantId: ctx.tenantId, isActive: true, reorderPoint: { gt: 0 } },
        include: { stockBalances: true },
      })
      const supplier = await prisma.supplier.findFirst({ where: { tenantId: ctx.tenantId, isActive: true } })
      const warehouse = await prisma.warehouse.findFirst({ where: { tenantId: ctx.tenantId, isActive: true } })
      if (!supplier || !warehouse) return NextResponse.json({ error: 'Tedarikçi veya depo yok' }, { status: 400 })
      const lines = products
        .map((p) => {
          const on = p.stockBalances.reduce((s, b) => s + b.onHand - b.reserved, 0)
          if (on > p.reorderPoint) return null
          return { productId: p.id, quantity: p.reorderQty || Math.max(1, p.reorderPoint), unitCost: p.costPrice || 0 }
        })
        .filter(Boolean) as Array<{ productId: string; quantity: number; unitCost: number }>
      if (!lines.length) return NextResponse.json({ success: true, created: false })
      const po = await prisma.purchaseOrder.create({
        data: {
          tenantId: ctx.tenantId,
          supplierId: supplier.id,
          warehouseId: warehouse.id,
          documentNo: nextDoc('PO'),
          note: 'Yeniden sipariş önerisi',
          status: 'DRAFT',
          lines: { create: lines },
        },
      })
      return NextResponse.json({ success: true, purchase: po })
    }
    return NextResponse.json({ error: 'Bilinmeyen işlem' }, { status: 400 })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
