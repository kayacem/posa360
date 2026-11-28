import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const { id, all } = await req.json()
    if (all) {
      await prisma.stockAlert.updateMany({ where: { tenantId: ctx.tenantId }, data: { isRead: true } })
    } else {
      await prisma.stockAlert.updateMany({ where: { id, tenantId: ctx.tenantId }, data: { isRead: true } })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
