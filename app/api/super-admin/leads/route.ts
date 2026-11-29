import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import prisma from '@/lib/db'
import { startPaidPlan } from '@/lib/saas-billing'

export async function GET() {
  const session = await auth()
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  }
  const leads = await prisma.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
  return NextResponse.json({ leads })
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  }
  const body = await req.json()
  const id = String(body.id || '')
  if (!id) return NextResponse.json({ error: 'id gerekli' }, { status: 400 })

  if (body.action === 'paid') {
    const lead = await startPaidPlan(id, String(body.paymentMethod || 'havale'))
    return NextResponse.json({ lead })
  }

  const lead = await prisma.lead.update({
    where: { id },
    data: { status: String(body.status || 'CONTACTED') },
  })
  return NextResponse.json({ lead })
}
