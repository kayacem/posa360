import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const session = await auth()
    const tenant = await getTenantContext()
    if (!session?.user?.email || !tenant) {
      return NextResponse.json({ error: 'Giriş gerekli' }, { status: 401 })
    }
    const customer = await prisma.customer.findFirst({
      where: { tenantId: tenant.id, email: session.user.email },
    })
    if (!customer) return NextResponse.json({ error: 'Müşteri yok' }, { status: 404 })
    const { productId, rating, title, comment } = await req.json()
    const score = Math.min(5, Math.max(1, Number(rating) || 5))
    const bought = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { customerId: customer.id, paymentStatus: 'PAID' },
      },
    })
    await prisma.review.create({
      data: {
        customerId: customer.id,
        productId,
        rating: score,
        title: title || null,
        comment: comment || null,
        isApproved: Boolean(bought),
      },
    })
    return NextResponse.json({ success: true, pending: !bought })
  } catch {
    return NextResponse.json({ error: 'Yorum kaydedilemedi' }, { status: 500 })
  }
}
