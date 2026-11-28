import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  const tenant = await getTenantContext()
  if (!tenant) return NextResponse.json({ options: [] })
  const subtotal = Number(req.nextUrl.searchParams.get('subtotal') || 0)
  const rules = await prisma.shippingRule.findMany({
    where: { tenantId: tenant.id, isActive: true },
    orderBy: { priority: 'desc' },
  })
  const options = (rules.length ? rules : [{ id: 'default', name: 'Standart kargo', cost: 29.9, minOrderAmount: null }]).map(
    (rule) => {
      const free = rule.minOrderAmount != null && subtotal >= rule.minOrderAmount
      return {
        id: rule.id,
        name: rule.name,
        cost: free ? 0 : rule.cost,
      }
    }
  )
  if (subtotal >= 500 && !options.some((row) => row.cost === 0)) {
    options.unshift({ id: 'free', name: 'Ücretsiz kargo (500 TL üzeri)', cost: 0 })
  }
  return NextResponse.json({ options })
}
