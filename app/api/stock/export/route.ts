import { NextRequest, NextResponse } from 'next/server'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireStock('warehouse')
    const kind = req.nextUrl.searchParams.get('kind') || 'balances'
    if (kind === 'balances') {
      const rows = await prisma.stockBalance.findMany({
        where: { tenantId: ctx.tenantId, ...(ctx.warehouseIds.length ? { warehouseId: { in: ctx.warehouseIds } } : {}) },
        include: { product: true, warehouse: true },
      })
      const csv = [
        'Depo,SKU,Urun,Eldeki,Rezerve,Yolda,Kullanilabilir,OrtMaliyet',
        ...rows.map((r) =>
          [
            r.warehouse.name,
            r.product.sku,
            `"${r.product.name}"`,
            r.onHand,
            r.reserved,
            r.inbound,
            r.onHand - r.reserved,
            ctx.canSeeCost ? r.avgCost : '',
          ].join(',')
        ),
      ].join('\n')
      return new NextResponse(csv, {
        headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename=stok.csv' },
      })
    }
    const moves = await prisma.stockMovement.findMany({
      where: { tenantId: ctx.tenantId },
      include: { product: true, warehouse: true },
      orderBy: { createdAt: 'desc' },
      take: 5000,
    })
    const csv = [
      'Tarih,Belge,Tip,SKU,Urun,Depo,Miktar,Maliyet,Kullanici,Aciklama',
      ...moves.map((m) =>
        [
          m.createdAt.toISOString(),
          m.documentNo || '',
          m.kind,
          m.product.sku,
          `"${m.product.name}"`,
          m.warehouse?.name || '',
          m.quantity,
          ctx.canSeeCost ? m.unitCost : '',
          m.userId || '',
          `"${(m.note || '').replace(/"/g, '')}"`,
        ].join(',')
      ),
    ].join('\n')
    return new NextResponse(csv, {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename=hareket.csv' },
    })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
