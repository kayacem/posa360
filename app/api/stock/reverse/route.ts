import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { reverseMovement } from '@/lib/stock'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const { id } = await req.json()
    const row = await reverseMovement(ctx.tenantId, id, ctx.userId)
    await prisma.auditLog.create({
      data: {
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        action: 'STOCK_REVERSE',
        entity: 'StockMovement',
        entityId: id,
      },
    })
    return NextResponse.json({ success: true, movement: row })
  } catch (error) {
    if (error instanceof Error && (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN')) {
      return permissionDeniedResponse(error)
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Ters kayıt alınamadı' }, { status: 400 })
  }
}
