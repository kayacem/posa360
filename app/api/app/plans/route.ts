import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { billingAccount } from '@/lib/saas-billing'

export async function GET() {
  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      slug: true,
      name: true,
      description: true,
      monthlyPrice: true,
      yearlyPrice: true,
      maxProducts: true,
      maxStaff: true,
      highlighted: true,
    },
  })
  const account = billingAccount()
  return NextResponse.json({
    plans,
    billing: {
      hasIban: Boolean(account.iban),
      name: account.name,
      bank: account.bank,
      iban: account.iban,
    },
  })
}
