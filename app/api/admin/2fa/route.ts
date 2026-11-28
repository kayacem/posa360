import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import prisma from '@/lib/db'
import { generateTotpSecret, totpOtpauthUrl, verifyTotp } from '@/lib/totp'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const session = await auth()
    if (!session?.user?.id || !['TENANT_OWNER', 'TENANT_ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
    }
    const body = await req.json()
    if (body.action === 'start') {
      const secret = generateTotpSecret()
      await prisma.user.update({
        where: { id: session.user.id },
        data: { twoFactorSecret: secret, twoFactorEnabled: false },
      })
      return NextResponse.json({
        secret,
        otpauth: totpOtpauthUrl(session.user.email || 'admin', secret),
      })
    }
    if (body.action === 'confirm') {
      const user = await prisma.user.findUnique({ where: { id: session.user.id } })
      if (!user?.twoFactorSecret || !verifyTotp(user.twoFactorSecret, body.token)) {
        return NextResponse.json({ error: 'Kod hatalı' }, { status: 400 })
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorEnabled: true },
      })
      return NextResponse.json({ success: true })
    }
    if (body.action === 'disable') {
      const user = await prisma.user.findUnique({ where: { id: session.user.id } })
      if (user?.twoFactorEnabled && user.twoFactorSecret && !verifyTotp(user.twoFactorSecret, body.token)) {
        return NextResponse.json({ error: 'Kod hatalı' }, { status: 400 })
      }
      await prisma.user.update({
        where: { id: session.user.id },
        data: { twoFactorEnabled: false, twoFactorSecret: null },
      })
      return NextResponse.json({ success: true })
    }
    return NextResponse.json({ error: 'Bilinmeyen işlem' }, { status: 400 })
  } catch {
    return NextResponse.json({ error: '2FA güncellenemedi' }, { status: 500 })
  }
}
