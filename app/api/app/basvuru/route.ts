import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import prisma from '@/lib/db'
import { assertSameOrigin } from '@/lib/csrf'
import { addPlanDays, billingAccount, startPaidPlan } from '@/lib/saas-billing'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const body = await req.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const phone = String(body.phone || '').trim()
    const company = String(body.company || '').trim()
    const message = String(body.message || '').trim()
    const planSlug = String(body.plan || body.planSlug || '').trim().toLowerCase()
    const billingInterval = body.billing === 'yearly' ? 'yearly' : 'monthly'
    const method = String(body.paymentMethod || 'havale').trim()
    const paidDeclared = Boolean(body.paid)

    if (!name || !email || !phone) {
      return NextResponse.json({ error: 'Ad, e-posta ve telefon zorunlu' }, { status: 400 })
    }

    const plan = await prisma.plan.findFirst({ where: { slug: planSlug, isActive: true } })
    if (!plan) return NextResponse.json({ error: 'Paket seçin' }, { status: 400 })

    const amount = billingInterval === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice
    const ref = `P360-${randomBytes(3).toString('hex').toUpperCase()}`
    const account = billingAccount()

    const lead = await prisma.lead.create({
      data: {
        name,
        email,
        phone,
        company: company || null,
        message:
          message ||
          `${plan.name} paketi · ${billingInterval === 'yearly' ? 'yıllık' : '30 gün'} · ${amount} TL`,
        source: 'basvuru',
        status: 'NEW',
        planSlug: plan.slug,
        billingInterval,
        amount,
        paymentMethod: method,
        paymentStatus: 'PENDING',
        paymentRef: ref,
      },
    })

    if (paidDeclared && method === 'havale') {
      const paid = await startPaidPlan(lead.id, 'havale')
      return NextResponse.json({
        success: true,
        id: paid.id,
        paymentStatus: paid.paymentStatus,
        planEndsAt: paid.planEndsAt,
        paymentRef: ref,
        amount,
        plan: plan.slug,
        billing: { ...account, hasIban: Boolean(account.iban) },
      })
    }

    return NextResponse.json({
      success: true,
      id: lead.id,
      paymentStatus: lead.paymentStatus,
      planEndsAt: addPlanDays(new Date(), billingInterval),
      paymentRef: ref,
      amount,
      plan: plan.slug,
      billing: { ...account, hasIban: Boolean(account.iban) },
    })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Başvuru alınamadı'
    return NextResponse.json({ error: msg === 'CSRF' ? 'Geçersiz istek' : msg }, { status: 400 })
  }
}
