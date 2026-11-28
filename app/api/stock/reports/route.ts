import { NextRequest, NextResponse } from 'next/server'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireStock('warehouse')
    const kind = req.nextUrl.searchParams.get('kind') || 'value'
    const warehouseId = req.nextUrl.searchParams.get('warehouseId') || undefined
    const from = req.nextUrl.searchParams.get('from')
    const to = req.nextUrl.searchParams.get('to')
    const wh = warehouseId ? { warehouseId } : ctx.warehouseIds.length ? { warehouseId: { in: ctx.warehouseIds } } : {}
    const createdAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    }

    if (kind === 'value') {
      const rows = await prisma.stockBalance.findMany({
        where: { tenantId: ctx.tenantId, ...wh },
        include: { product: { include: { categories: { include: { category: true } } } }, warehouse: true },
      })
      const data = rows.map((r) => ({
        warehouse: r.warehouse.name,
        sku: r.product.sku,
        name: r.product.name,
        category: r.product.categories[0]?.category.name || '',
        onHand: r.onHand,
        reserved: r.reserved,
        inbound: r.inbound,
        available: r.onHand - r.reserved,
        value: ctx.canSeeCost ? r.onHand * r.avgCost : null,
        avgCost: ctx.canSeeCost ? r.avgCost : null,
      }))
      return NextResponse.json({ rows: data, totalValue: data.reduce((s, r) => s + (r.value || 0), 0) })
    }

    if (kind === 'abc') {
      const items = await prisma.orderItem.groupBy({
        by: ['productId'],
        where: { order: { tenantId: ctx.tenantId, createdAt: Object.keys(createdAt).length ? createdAt : undefined } },
        _sum: { total: true, quantity: true },
      })
      const sorted = [...items].sort((a, b) => (b._sum.total || 0) - (a._sum.total || 0))
      const grand = sorted.reduce((s, r) => s + (r._sum.total || 0), 0) || 1
      let acc = 0
      const rows = []
      for (const row of sorted) {
        acc += row._sum.total || 0
        const share = acc / grand
        rows.push({
          productId: row.productId,
          revenue: row._sum.total,
          qty: row._sum.quantity,
          class: share <= 0.8 ? 'A' : share <= 0.95 ? 'B' : 'C',
        })
      }
      return NextResponse.json({ rows })
    }

    if (kind === 'turnover') {
      const products = await prisma.product.findMany({
        where: { tenantId: ctx.tenantId },
        include: { stockBalances: true },
      })
      const sold = await prisma.stockMovement.groupBy({
        by: ['productId'],
        where: { tenantId: ctx.tenantId, kind: { in: ['SALE', 'SHIP'] }, createdAt: Object.keys(createdAt).length ? createdAt : undefined },
        _sum: { quantity: true },
      })
      const map = new Map(sold.map((s) => [s.productId, Math.abs(s._sum.quantity || 0)]))
      const days = settingDays(from, to)
      const rows = products.map((p) => {
        const avgStock = Math.max(1, p.stockBalances.reduce((s, b) => s + b.onHand, 0))
        const out = map.get(p.id) || 0
        return {
          sku: p.sku,
          name: p.name,
          avgStock,
          sold: out,
          turnover: out / avgStock,
          daysOnHand: out ? Math.round((avgStock / out) * days) : null,
          dead: !p.lastMovementAt || Date.now() - p.lastMovementAt.getTime() > 90 * 86400000,
        }
      })
      return NextResponse.json({ rows })
    }

    if (kind === 'waste') {
      const rows = await prisma.stockMovement.findMany({
        where: { tenantId: ctx.tenantId, kind: 'WASTE', ...wh, ...(Object.keys(createdAt).length ? { createdAt } : {}) },
        include: { product: true, warehouse: true },
        orderBy: { createdAt: 'desc' },
        take: 500,
      })
      return NextResponse.json({
        rows: rows.map((r) => ({
          date: r.createdAt,
          sku: r.product.sku,
          name: r.product.name,
          warehouse: r.warehouse?.name,
          qty: r.quantity,
          cost: ctx.canSeeCost ? r.unitCost * Math.abs(r.quantity) : null,
        })),
      })
    }

    if (kind === 'count-diff') {
      const counts = await prisma.inventoryCount.findMany({
        where: { tenantId: ctx.tenantId, status: 'POSTED' },
        include: { lines: true, warehouse: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      })
      return NextResponse.json({ counts })
    }

    if (kind === 'supplier') {
      const pos = await prisma.purchaseOrder.findMany({
        where: { tenantId: ctx.tenantId },
        include: { supplier: true, lines: true, receipts: { include: { lines: true } } },
      })
      const rows = pos.map((p) => {
        const ordered = p.lines.reduce((s, l) => s + l.quantity, 0)
        const received = p.lines.reduce((s, l) => s + l.receivedQty, 0)
        const damaged = p.receipts.flatMap((r) => r.lines).reduce((s, l) => s + l.damagedQty, 0)
        return {
          supplier: p.supplier.name,
          documentNo: p.documentNo,
          leadTime: p.supplier.leadTimeDays,
          fillRate: ordered ? received / ordered : 0,
          damaged,
        }
      })
      return NextResponse.json({ rows })
    }

    const moves = await prisma.stockMovement.findMany({
      where: { tenantId: ctx.tenantId, ...wh, ...(Object.keys(createdAt).length ? { createdAt } : {}) },
      include: { product: true, warehouse: true },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    })
    return NextResponse.json({
      rows: moves.map((m) => ({
        date: m.createdAt,
        kind: m.kind,
        sku: m.product.sku,
        name: m.product.name,
        warehouse: m.warehouse?.name,
        qty: m.quantity,
        doc: m.documentNo,
        cost: ctx.canSeeCost ? m.unitCost : null,
        note: m.note,
      })),
    })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}

function settingDays(from?: string | null, to?: string | null) {
  if (!from) return 30
  const a = new Date(from).getTime()
  const b = to ? new Date(to).getTime() : Date.now()
  return Math.max(1, Math.round((b - a) / 86400000))
}
