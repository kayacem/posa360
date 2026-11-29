import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import prisma from '@/lib/db'
import { extendTenantPeriod } from '@/lib/saas-billing'

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await await auth()
    if (!session || session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
    }

    const { status, action } = await req.json()
    const id = (await context.params).id

    if (action === 'extend') {
      const result = await extendTenantPeriod(id, { note: 'Süper admin: ödeme alındı' })
      return NextResponse.json({ success: true, ...result })
    }

    if (!['ACTIVE', 'SUSPENDED', 'TRIAL', 'CANCELLED'].includes(status)) {
      return NextResponse.json({ error: 'Geçersiz durum' }, { status: 400 })
    }

    await prisma.tenant.update({
      where: { id },
      data: { status },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
