import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAccounting, permissionDeniedResponse, assertNotReadOnly } from '@/lib/accounting-access'
import { ensureAccounting } from '@/lib/accounting'
import { classNo } from '@/lib/tdhp'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAccounting(false)
    await ensureAccounting(ctx.tenantId)
    const q = req.nextUrl.searchParams.get('q') || ''
    const rows = await prisma.accAccount.findMany({
      where: {
        tenantId: ctx.tenantId,
        ...(q
          ? { OR: [{ code: { startsWith: q } }, { name: { contains: q, mode: 'insensitive' } }] }
          : {}),
      },
      orderBy: { code: 'asc' },
      take: 400,
    })
    return NextResponse.json({ rows })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireAccounting(true)
    assertNotReadOnly(ctx)
    await ensureAccounting(ctx.tenantId)
    const body = await req.json()
    if (body.action === 'toggle') {
      await prisma.accAccount.updateMany({
        where: { id: body.id, tenantId: ctx.tenantId },
        data: { isActive: body.isActive !== false },
      })
      return NextResponse.json({ success: true })
    }
    const parent = String(body.code || '').includes('.')
      ? String(body.code).split('.').slice(0, -1).join('.')
      : null
    if (parent) {
      await prisma.accAccount.updateMany({
        where: { tenantId: ctx.tenantId, code: parent },
        data: { isLeaf: false },
      })
    }
    const row = await prisma.accAccount.create({
      data: {
        tenantId: ctx.tenantId,
        code: String(body.code),
        name: body.name,
        type: body.type || 'ASSET',
        classNo: classNo(body.code),
        parentId: parent,
        currency: body.currency || 'TRY',
      },
    })
    return NextResponse.json({ success: true, account: row })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
