import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { cancelAndRelease } from '@/lib/payments/fulfill'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req)
    const { id } = await context.params
    const tenant = await getTenantContext()
    const session = await auth()
    if (!tenant) return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
    const order = await prisma.order.findFirst({ where: { id, tenantId: tenant.id } })
    if (!order) return NextResponse.json({ error: 'Sipariş yok' }, { status: 404 })
    const isOwner = session?.user?.email && session.user.email === order.customerEmail
    const isStaff = session && ['TENANT_OWNER', 'TENANT_ADMIN', 'TENANT_STAFF'].includes(session.user.role)
    if (!isOwner && !isStaff) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
    if (!['PENDING', 'CONFIRMED'].includes(order.status) || order.paymentStatus === 'PAID') {
      if (!(isStaff && ['PENDING', 'CONFIRMED', 'PREPARING'].includes(order.status))) {
        return NextResponse.json({ error: 'Bu sipariş iptal edilemez. İade talebi açın.' }, { status: 400 })
      }
    }
    await cancelAndRelease(order.id, 'Müşteri/personel iptali')
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'İptal edilemedi' }, { status: 500 })
  }
}
