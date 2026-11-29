import prisma from '@/lib/db'

export function addPlanDays(from: Date, interval: 'monthly' | 'yearly') {
  const next = new Date(from)
  next.setDate(next.getDate() + (interval === 'yearly' ? 365 : 30))
  return next
}

export function periodLabel(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function billingAccount() {
  return {
    iban: (process.env.POSA360_BILLING_IBAN || '').replace(/\s/g, ''),
    name: process.env.POSA360_BILLING_ACCOUNT_NAME || 'POSA360',
    bank: process.env.POSA360_BILLING_BANK || '',
  }
}

export async function startPaidPlan(leadId: string, method: string) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) throw new Error('Başvuru yok')
  const now = new Date()
  const interval = lead.billingInterval === 'yearly' ? 'yearly' : 'monthly'
  const ends = lead.planEndsAt && lead.paymentStatus === 'PAID' ? lead.planEndsAt : addPlanDays(now, interval)
  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      paymentStatus: 'PAID',
      paymentMethod: method || lead.paymentMethod,
      paidAt: lead.paidAt || now,
      planStartsAt: lead.planStartsAt || now,
      planEndsAt: ends,
      status: lead.status === 'NEW' ? 'CONTACTED' : lead.status,
    },
  })
  if (updated.tenantId) {
    await prisma.tenant.update({
      where: { id: updated.tenantId },
      data: {
        status: 'ACTIVE',
        trialEndsAt: null,
        nextPaymentDue: ends,
        lastPaymentDate: now,
        lastPaymentStatus: 'PAID',
      },
    })
    await prisma.tenantPayment.upsert({
      where: { tenantId_period: { tenantId: updated.tenantId, period: periodLabel(now) } },
      update: { status: 'PAID', paidAt: now, amount: updated.amount },
      create: {
        tenantId: updated.tenantId,
        period: periodLabel(now),
        amount: updated.amount,
        status: 'PAID',
        paidAt: now,
        dueDate: ends,
        notes: 'Siteden paket ödemesi',
      },
    })
  }
  return updated
}
