import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { requireTenantPermission, permissionDeniedResponse } from '@/lib/permissions'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    await requireTenantPermission('settings')
    const tenant = await getTenantContext()
    if (!tenant) return NextResponse.json({ error: 'Mağaza yok' }, { status: 404 })
    const body = await req.json()
    const coupon = await prisma.coupon.create({
      data: {
        tenantId: tenant.id,
        code: String(body.code || '').trim().toUpperCase(),
        description: body.description || '',
        type: body.type === 'fixed' ? 'fixed' : 'percentage',
        value: Number(body.value) || 0,
        minOrderAmount: body.minOrderAmount ? Number(body.minOrderAmount) : null,
        maxDiscountAmount: body.maxDiscountAmount ? Number(body.maxDiscountAmount) : null,
        usageLimit: body.usageLimit ? Number(body.usageLimit) : null,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
        isActive: body.isActive !== false,
      },
    })
    return NextResponse.json({ success: true, coupon })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
