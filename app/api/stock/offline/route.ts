import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { postMovement, type MoveKind } from '@/lib/stock'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const { events } = (await req.json()) as {
      events: Array<{
        productId: string
        warehouseId: string
        quantity: number
        kind: MoveKind
        note?: string
        serial?: string
        lotCode?: string
        clientId: string
      }>
    }
    const results = []
    for (const event of events || []) {
      try {
        const movement = await postMovement({
          tenantId: ctx.tenantId,
          productId: event.productId,
          warehouseId: event.warehouseId,
          quantity: event.quantity,
          kind: event.kind || 'COUNT_PLUS',
          note: event.note || `çevrimdışı ${event.clientId}`,
          userId: ctx.userId,
          serial: event.serial,
          lotCode: event.lotCode,
        })
        results.push({ clientId: event.clientId, ok: true, id: movement.id })
      } catch (err) {
        results.push({ clientId: event.clientId, ok: false, error: err instanceof Error ? err.message : 'hata' })
      }
    }
    return NextResponse.json({ success: true, results })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
