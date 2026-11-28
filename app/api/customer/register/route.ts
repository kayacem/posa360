import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { assertSameOrigin } from '@/lib/csrf'
import { rateLimit, clientIp } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const tenant = await getTenantContext()
    if (!tenant || tenant.type !== 'storefront') {
      return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
    }
    if (!rateLimit(`reg:${clientIp(req.headers)}`, 8, 60_000)) {
      return NextResponse.json({ error: 'Çok fazla deneme' }, { status: 429 })
    }
    const body = await req.json()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    const firstName = String(body.firstName || '').trim()
    const lastName = String(body.lastName || '').trim()
    if (!email || password.length < 8 || !firstName || !lastName) {
      return NextResponse.json({ error: 'Ad, soyad, e-posta ve en az 8 karakter şifre gerekli' }, { status: 400 })
    }
    const exists = await prisma.customer.findFirst({ where: { tenantId: tenant.id, email } })
    if (exists?.password) return NextResponse.json({ error: 'Bu e-posta kayıtlı' }, { status: 400 })
    const hashed = await hashPassword(password)
    await prisma.customer.upsert({
      where: { tenantId_email: { tenantId: tenant.id, email } },
      update: { password: hashed, firstName, lastName, phone: body.phone || undefined },
      create: {
        tenantId: tenant.id,
        email,
        password: hashed,
        firstName,
        lastName,
        phone: body.phone || null,
      },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Kayıt başarısız' }, { status: 500 })
  }
}
