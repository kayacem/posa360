import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAccounting, permissionDeniedResponse, assertNotReadOnly, assertIp } from '@/lib/accounting-access'
import { ensureAccounting, postVoucher, reverseVoucher, type PostVoucherInput } from '@/lib/accounting'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAccounting(false)
    await ensureAccounting(ctx.tenantId)
    const type = req.nextUrl.searchParams.get('type') || undefined
    const q = req.nextUrl.searchParams.get('q') || undefined
    const rows = await prisma.accVoucher.findMany({
      where: {
        tenantId: ctx.tenantId,
        ...(type ? { type } : {}),
        ...(q ? { OR: [{ description: { contains: q } }, { number: Number(q) || -1 }] } : {}),
      },
      include: { lines: { include: { account: true } } },
      orderBy: [{ date: 'desc' }, { number: 'desc' }],
      take: 200,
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
    assertIp(ctx.setting, req)
    await ensureAccounting(ctx.tenantId)
    const body = await req.json()
    if (body.action === 'reverse') {
      const rev = await reverseVoucher(ctx.tenantId, body.id, ctx.userId)
      await prisma.auditLog.create({
        data: {
          tenantId: ctx.tenantId,
          userId: ctx.userId,
          action: 'ACC_REVERSE',
          entity: 'AccVoucher',
          entityId: body.id,
          changes: JSON.stringify({ reverse: rev.id }),
        },
      })
      return NextResponse.json({ success: true, voucher: rev })
    }
    const voucher = await postVoucher({
      tenantId: ctx.tenantId,
      date: body.date ? new Date(body.date) : new Date(),
      type: (body.type || 'MAHSUP') as PostVoucherInput['type'],
      description: body.description || '',
      lines: body.lines || [],
      currency: body.currency,
      fxRate: Number(body.fxRate) || 1,
      source: body.source || 'MANUAL',
      sourceId: body.sourceId,
      userId: ctx.userId,
      costCenterId: body.costCenterId,
      projectId: body.projectId,
    })
    await prisma.auditLog.create({
      data: {
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        action: 'ACC_VOUCHER',
        entity: 'AccVoucher',
        entityId: voucher.id,
        changes: JSON.stringify({ number: voucher.number, type: voucher.type }),
      },
    })
    return NextResponse.json({ success: true, voucher })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
