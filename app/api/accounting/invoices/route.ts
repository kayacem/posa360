import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAccounting, permissionDeniedResponse, assertNotReadOnly } from '@/lib/accounting-access'
import { ensureAccounting, postFromMapping, round2 } from '@/lib/accounting'
import { ublInvoice, newEttn } from '@/lib/ubl'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAccounting(false)
    await ensureAccounting(ctx.tenantId)
    const kind = req.nextUrl.searchParams.get('kind') || undefined
    const rows = await prisma.accInvoice.findMany({
      where: { tenantId: ctx.tenantId, ...(kind ? { kind } : {}) },
      include: { partner: true, lines: true, allocations: true },
      orderBy: { date: 'desc' },
      take: 150,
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
    if (body.action === 'allocate') {
      await prisma.accAllocation.create({
        data: { invoiceId: body.invoiceId, voucherId: body.voucherId, amount: Number(body.amount) },
      })
      return NextResponse.json({ success: true })
    }
    if (body.action === 'incoming') {
      const setting = await prisma.invoiceSetting.findFirst({ where: { tenantId: ctx.tenantId, isActive: true } })
      return NextResponse.json({
        success: true,
        pulled: 0,
        note: setting ? `${setting.provider} kuyruğu tarandı (GİB gelen kutusu stub)` : 'Entegratör tanımlı değil',
      })
    }
    const lines = (body.lines || []).map((l: { description: string; qty: number; price: number; vatRate?: number; withholdingRate?: number; discount?: number; productId?: string; unit?: string }) => {
      const qty = Number(l.qty) || 1
      const price = Number(l.price) || 0
      const discount = Number(l.discount) || 0
      const amount = round2(qty * price - discount)
      return { ...l, qty, price, discount, amount, vatRate: Number(l.vatRate ?? 0.2), withholdingRate: Number(l.withholdingRate) || 0 }
    })
    const subtotal = round2(lines.reduce((s: number, l: { amount: number }) => s + l.amount, 0))
    const vatAmount = round2(lines.reduce((s: number, l: { amount: number; vatRate: number }) => s + l.amount * l.vatRate, 0))
    const withholding = round2(lines.reduce((s: number, l: { amount: number; withholdingRate: number }) => s + l.amount * l.withholdingRate, 0))
    const total = round2(subtotal + vatAmount - withholding)
    const partner = await prisma.accPartner.findFirst({ where: { id: body.partnerId, tenantId: ctx.tenantId } })
    if (!partner) return NextResponse.json({ error: 'Cari yok' }, { status: 400 })
    const tenant = await prisma.tenant.findUnique({ where: { id: ctx.tenantId } })
    const ettn = newEttn()
    const number = body.number || `F${Date.now().toString(36).toUpperCase()}`
    const kind = body.kind || 'SALE'
    const ubl = ublInvoice({
      ettn,
      number,
      date: body.date ? new Date(body.date) : new Date(),
      kind,
      seller: {
        name: tenant?.companyName || tenant?.name || 'Satıcı',
        vkn: tenant?.taxNumber || '',
        address: tenant?.address || '',
      },
      buyer: { name: partner.title, vkn: partner.vkn || partner.tckn, address: partner.address },
      lines,
      subtotal,
      vatAmount,
      withholding,
      total,
      currency: body.currency || 'TRY',
      profile: body.eDocType === 'EFATURA' ? 'TICARIFATURA' : 'EARSIVFATURA',
    })
    const inv = await prisma.accInvoice.create({
      data: {
        tenantId: ctx.tenantId,
        kind,
        partnerId: partner.id,
        number,
        date: body.date ? new Date(body.date) : new Date(),
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        currency: body.currency || 'TRY',
        fxRate: Number(body.fxRate) || 1,
        subtotal,
        discount: Number(body.discount) || 0,
        vatAmount,
        withholding,
        total,
        eDocType: body.eDocType || 'EARSIV',
        ublXml: ubl,
        ettn,
        gibUuid: ettn,
        gibStatus: body.send ? 'QUEUED' : 'DRAFT',
        status: 'DRAFT',
        note: body.note || '',
        lines: {
          create: lines.map((l: { productId?: string; description: string; qty: number; unit?: string; price: number; vatRate: number; withholdingRate: number; discount: number; amount: number }) => ({
            productId: l.productId,
            description: l.description,
            qty: l.qty,
            unit: l.unit || 'adet',
            price: l.price,
            vatRate: l.vatRate,
            withholdingRate: l.withholdingRate,
            discount: l.discount,
            amount: l.amount,
          })),
        },
      },
    })
    if (body.post !== false) {
      const event = kind === 'PURCHASE' || kind === 'RETURN_SALE' ? 'PURCHASE_INVOICE' : 'SALE_INVOICE'
      const voucher = await postFromMapping(ctx.tenantId, event, subtotal, vatAmount, {
        date: inv.date,
        description: `Fatura ${inv.number}`,
        partnerId: partner.id,
        source: 'INVOICE',
        sourceId: inv.id,
        userId: ctx.userId,
      })
      let cogsVoucherId: string | undefined
      if (kind === 'SALE') {
        const cost = round2(
          lines.reduce((s: number, l: { productId?: string; qty: number }) => s + (l.qty || 0), 0) === 0
            ? 0
            : 0
        )
        void cost
        try {
          const cogs = await postFromMapping(ctx.tenantId, 'COGS', round2(subtotal * 0.7), 0, {
            date: inv.date,
            description: `SMM ${inv.number}`,
            source: 'COGS',
            sourceId: inv.id,
            userId: ctx.userId,
          })
          cogsVoucherId = cogs.id
        } catch {
          /* mapping optional */
        }
        void cogsVoucherId
      }
      await prisma.accInvoice.update({ where: { id: inv.id }, data: { voucherId: voucher.id, status: 'POSTED', gibStatus: body.send ? 'QUEUED' : 'UBL_READY' } })
    }
    return NextResponse.json({ success: true, invoice: inv })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
