import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { notifyOrder } from '@/lib/notify'
import { assertSameOrigin } from '@/lib/csrf'
import { rateLimit, clientIp } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const tenant = await getTenantContext()
    if (!tenant) return NextResponse.json({ ok: true })
    if (!rateLimit(`reset:${clientIp(req.headers)}`, 5, 60_000)) {
      return NextResponse.json({ ok: true })
    }
    const { email } = await req.json()
    const customer = await prisma.customer.findFirst({
      where: { tenantId: tenant.id, email: String(email || '').toLowerCase() },
    })
    if (!customer) return NextResponse.json({ ok: true })
    const token = crypto.randomBytes(32).toString('hex')
    await prisma.passwordResetToken.create({
      data: {
        email: customer.email,
        token,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    })
    const origin = `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('host')}`
    await notifyOrder(tenant.id, {
      to: customer.email,
      subject: 'Şifre sıfırlama',
      body: `${origin}/account/sifre-sifirla?token=${token}`,
    })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: true })
  }
}

export async function PUT(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const { token, password } = await req.json()
    if (!token || String(password || '').length < 8) {
      return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
    }
    const row = await prisma.passwordResetToken.findUnique({ where: { token: String(token) } })
    if (!row || row.usedAt || row.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Bağlantı geçersiz veya süresi dolmuş' }, { status: 400 })
    }
    const tenant = await getTenantContext()
    const hashed = await hashPassword(String(password))
    await prisma.$transaction([
      prisma.customer.updateMany({
        where: { email: row.email, ...(tenant ? { tenantId: tenant.id } : {}) },
        data: { password: hashed },
      }),
      prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    ])
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 })
  }
}
