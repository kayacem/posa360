import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { assertSameOrigin } from '@/lib/csrf'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sendPlatformMail } from '@/lib/mail'

function originOf(req: NextRequest) {
  const proto = (req.headers.get('x-forwarded-proto') || 'https').split(',')[0].trim()
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'posa360.com'
  return `${proto}://${host}`
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    if (!rateLimit(`mreset:${clientIp(req.headers)}`, 5, 60_000)) {
      return NextResponse.json({ ok: true })
    }
    const { email } = await req.json()
    const normalized = String(email || '').trim().toLowerCase()
    if (!normalized) return NextResponse.json({ ok: true })

    const user = await prisma.user.findUnique({ where: { email: normalized }, select: { email: true } })
    if (!user) return NextResponse.json({ ok: true })

    const token = crypto.randomBytes(32).toString('hex')
    await prisma.passwordResetToken.create({
      data: {
        email: user.email,
        token,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    })
    const origin = originOf(req)
    const link = `${origin}/musteri/sifre-sifirla?token=${token}`
    await sendPlatformMail({
      to: user.email,
      subject: 'POSA360 şifre sıfırlama',
      text: `Şifreni sıfırlamak için bu bağlantıya tıkla (1 saat geçerli):\n\n${link}\n`,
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
      return NextResponse.json({ error: 'Şifre en az 8 karakter olmalı' }, { status: 400 })
    }
    const row = await prisma.passwordResetToken.findUnique({ where: { token: String(token) } })
    if (!row || row.usedAt || row.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Bağlantı geçersiz veya süresi dolmuş' }, { status: 400 })
    }
    const hashed = await hashPassword(String(password))
    await prisma.$transaction([
      prisma.user.updateMany({ where: { email: row.email }, data: { password: hashed } }),
      prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    ])
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 })
  }
}
