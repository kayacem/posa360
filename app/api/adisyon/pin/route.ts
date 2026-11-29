import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAdisyon, permissionDeniedResponse } from '@/lib/adisyon-access'
import { adisyonRequest, ensureAdisyon, nestErrorMessage } from '@/lib/adisyon'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireAdisyon()
    const info = await ensureAdisyon(ctx.tenantId)
    const body = await req.json().catch(() => ({}))
    const pin = String(body.pin || '').trim()
    if (!/^\d{4,6}$/.test(pin)) {
      return NextResponse.json({ error: 'PIN 4 haneli olmalı' }, { status: 400 })
    }
    const result =
      pin.length === 6
        ? await adisyonRequest('', '/auth/mobile', {
            method: 'POST',
            body: JSON.stringify({ phone: info.adminPhone, pin }),
          })
        : await adisyonRequest('', '/auth/pin', {
            method: 'POST',
            body: JSON.stringify({ tenantSlug: info.adisyonSlug, pin }),
          })
    if (!result.ok) {
      return NextResponse.json({ error: nestErrorMessage(result.body) }, { status: result.status })
    }
    const payload = result.body as { accessToken?: string; user?: { name?: string; role?: string } }
    const res = NextResponse.json({
      ok: true,
      user: payload.user || null,
    })
    if (payload.accessToken) {
      res.cookies.set('posa360_adisyon_staff', payload.accessToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 8 * 3600,
      })
    }
    return res
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertSameOrigin(req)
    await requireAdisyon()
    const res = NextResponse.json({ ok: true })
    res.cookies.set('posa360_adisyon_staff', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 })
    return res
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
