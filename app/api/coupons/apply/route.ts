import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import { applyCoupon } from '@/lib/coupon'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const tenant = await getTenantContext()
    if (!tenant) return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
    const { code, subtotal } = await req.json()
    const result = await applyCoupon(tenant.id, String(code || ''), Number(subtotal) || 0)
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
    return NextResponse.json({
      ok: true,
      code: result.coupon.code,
      discount: result.discount,
      type: result.coupon.type,
      value: result.coupon.value,
    })
  } catch {
    return NextResponse.json({ error: 'Kupon uygulanamadı' }, { status: 400 })
  }
}
