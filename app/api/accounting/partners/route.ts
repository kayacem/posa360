import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAccounting, permissionDeniedResponse, assertNotReadOnly } from '@/lib/accounting-access'
import { ensureAccounting, partnerBalance } from '@/lib/accounting'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAccounting(false)
    await ensureAccounting(ctx.tenantId)
    const id = req.nextUrl.searchParams.get('id')
    if (id) {
      const partner = await prisma.accPartner.findFirst({ where: { id, tenantId: ctx.tenantId }, include: { invoices: { take: 50, orderBy: { date: 'desc' } } } })
      const bal = partner ? await partnerBalance(ctx.tenantId, partner.id) : null
      const lines = await prisma.accLine.findMany({
        where: { partnerId: id, voucher: { tenantId: ctx.tenantId, status: 'POSTED' } },
        include: { voucher: true, account: true },
        orderBy: { voucher: { date: 'desc' } },
        take: 200,
      })
      return NextResponse.json({ partner, balance: bal, lines })
    }
    const rows = await prisma.accPartner.findMany({
      where: { tenantId: ctx.tenantId },
      orderBy: { title: 'asc' },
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
    const data = {
      kind: body.kind || 'CUSTOMER',
      title: body.title,
      taxOffice: body.taxOffice || '',
      vkn: body.vkn || '',
      tckn: body.tckn || '',
      email: body.email || '',
      phone: body.phone || '',
      address: body.address || '',
      iban: body.iban || '',
      bankName: body.bankName || '',
      paymentTermDays: Number(body.paymentTermDays) || 0,
      riskLimit: Number(body.riskLimit) || 0,
      accountCode: body.accountCode || (body.kind === 'SUPPLIER' ? '320' : '120'),
      isActive: body.isActive !== false,
    }
    if (body.id) {
      await prisma.accPartner.updateMany({ where: { id: body.id, tenantId: ctx.tenantId }, data })
    } else {
      await prisma.accPartner.create({ data: { ...data, tenantId: ctx.tenantId } })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
