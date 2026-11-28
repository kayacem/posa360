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
    const { productId } = await req.json()
    const existing = await prisma.favorite.findUnique({
      where: { customerId_productId: { customerId: customer.id, productId } },
    })
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } })
      return NextResponse.json({ favorited: false })
    }
    await prisma.favorite.create({ data: { customerId: customer.id, productId } })
    return NextResponse.json({ favorited: true })
  } catch {
    return NextResponse.json({ error: 'Favori güncellenemedi' }, { status: 500 })
  }
}
