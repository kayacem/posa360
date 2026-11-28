import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import prisma from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
import { PLAN_LIMITS } from '@/lib/workspace-apps'

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session || !['TENANT_OWNER', 'TENANT_ADMIN', 'TENANT_STAFF'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  }
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') {
    return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
  }

  const body = await req.json()
  const action = String(body.action || '')

  if (action === 'profile') {
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    if (!name || !email) return NextResponse.json({ error: 'Ad ve e-posta gerekli' }, { status: 400 })
    const clash = await prisma.user.findFirst({ where: { email, NOT: { id: session.user.id } } })
    if (clash) return NextResponse.json({ error: 'Bu e-posta kullanımda' }, { status: 409 })
    await prisma.$transaction([
      prisma.user.update({ where: { id: session.user.id }, data: { name, email } }),
      prisma.tenant.update({
        where: { id: tenant.id },
        data: { contactPerson: name, contactEmail: email, contactPhone: body.phone ? String(body.phone) : undefined },
      }),
    ])
    return NextResponse.json({ success: true })
  }

  if (action === 'password') {
    const current = String(body.currentPassword || '')
    const next = String(body.newPassword || '')
    if (next.length < 8) return NextResponse.json({ error: 'Yeni şifre en az 8 karakter' }, { status: 400 })
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user || !(await verifyPassword(current, user.password))) {
      return NextResponse.json({ error: 'Mevcut şifre hatalı' }, { status: 400 })
    }
    await prisma.user.update({
      where: { id: session.user.id },
      data: { password: await hashPassword(next) },
    })
    return NextResponse.json({ success: true })
  }

  if (action === 'plan') {
    if (session.user.role !== 'TENANT_OWNER' && session.user.role !== 'TENANT_ADMIN') {
      return NextResponse.json({ error: 'Planı yalnızca yönetici değiştirir' }, { status: 403 })
    }
    const slug = String(body.plan || '').trim().toLowerCase()
    const plan = await prisma.plan.findFirst({ where: { slug, isActive: true } })
    if (!plan) return NextResponse.json({ error: 'Plan bulunamadı' }, { status: 400 })
    const billing = body.billing === 'yearly' ? 'yearly' : 'monthly'
    const due = new Date()
    due.setDate(due.getDate() + (billing === 'yearly' ? 365 : 30))
    const limits = PLAN_LIMITS[plan.slug] || {
      maxProducts: plan.maxProducts,
      maxOrders: plan.maxOrders,
      maxStaff: plan.maxStaff,
    }
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        plan: plan.slug,
        status: 'ACTIVE',
        billingInterval: billing,
        monthlyFee: billing === 'yearly' ? plan.yearlyPrice / 12 : plan.monthlyPrice,
        maxProducts: limits.maxProducts,
        maxOrders: limits.maxOrders,
        maxStaff: limits.maxStaff,
        nextPaymentDue: due,
        lastPaymentStatus: 'PENDING',
      },
    })
    return NextResponse.json({ success: true, plan: plan.slug, nextPaymentDue: due })
  }

  return NextResponse.json({ error: 'Geçersiz işlem' }, { status: 400 })
}
