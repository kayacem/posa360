import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const body = await req.json()
    if (body.id) {
      await prisma.supplier.update({
        where: { id: body.id },
        data: {
          name: body.name,
          email: body.email || '',
          phone: body.phone || '',
          taxNumber: body.taxNumber || '',
          address: body.address || '',
          paymentTermDays: Number(body.paymentTermDays) || 0,
          leadTimeDays: Number(body.leadTimeDays) || 7,
          isActive: body.isActive !== false,
        },
      })
    } else {
      await prisma.supplier.create({
        data: {
          tenantId: ctx.tenantId,
          name: body.name,
          email: body.email || '',
          phone: body.phone || '',
          taxNumber: body.taxNumber || '',
          address: body.address || '',
          paymentTermDays: Number(body.paymentTermDays) || 0,
          leadTimeDays: Number(body.leadTimeDays) || 7,
        },
      })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
