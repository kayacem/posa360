import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { startPaidPlan } from '@/lib/saas-billing'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const body = await req.json()
    const id = String(body.id || '')
    if (!id) return NextResponse.json({ error: 'Başvuru yok' }, { status: 400 })
    const paid = await startPaidPlan(id, String(body.paymentMethod || 'havale'))
    return NextResponse.json({
      success: true,
      id: paid.id,
      paymentStatus: paid.paymentStatus,
      planStartsAt: paid.planStartsAt,
      planEndsAt: paid.planEndsAt,
    })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Ödeme işlenemedi'
    return NextResponse.json({ error: msg === 'CSRF' ? 'Geçersiz istek' : msg }, { status: 400 })
  }
}
