import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { assertSameOrigin } from '@/lib/csrf'

async function customerOf() {
  const session = await auth()
  const tenant = await getTenantContext()
  if (!session?.user?.email || !tenant) return null
  return prisma.customer.findFirst({
    where: { tenantId: tenant.id, email: session.user.email },
  })
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const customer = await customerOf()
    if (!customer) return NextResponse.json({ error: 'Giriş gerekli' }, { status: 401 })
    const body = await req.json()
    if (body.isDefault) {
      await prisma.address.updateMany({ where: { customerId: customer.id }, data: { isDefault: false } })
    }
    const address = await prisma.address.create({
      data: {
        customerId: customer.id,
        title: body.title || 'Ev',
        firstName: body.firstName,
        lastName: body.lastName,
        phone: body.phone,
        addressLine1: body.addressLine1,
        addressLine2: body.addressLine2 || null,
        il: body.il,
        ilce: body.ilce,
        postalCode: body.postalCode,
        isDefault: Boolean(body.isDefault),
      },
    })
    return NextResponse.json({ success: true, address })
  } catch {
    return NextResponse.json({ error: 'Adres kaydedilemedi' }, { status: 500 })
  }
}
