import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAccounting, permissionDeniedResponse, assertNotReadOnly, assertIp } from '@/lib/accounting-access'
import {
  ensureAccounting,
  postVoucher,
  postFromMapping,
  closePeriod,
  openingVoucher,
  trialBalance,
  ledger,
  statements,
  reverseVoucher,
} from '@/lib/accounting'
import { pullTcmb } from '@/lib/tcmb'
import { xbrlGl, beratHash } from '@/lib/ubl'
import prisma from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAccounting(false)
    await ensureAccounting(ctx.tenantId)
    const action = req.nextUrl.searchParams.get('action') || 'dashboard'
    const year = Number(req.nextUrl.searchParams.get('year')) || new Date().getFullYear()
    if (action === 'dashboard') {
      const since = new Date()
      since.setDate(since.getDate() - 1)
      const [vouchersToday, openPeriod, dueTaxes, overdue, assets, checks] = await Promise.all([
        prisma.accVoucher.count({ where: { tenantId: ctx.tenantId, createdAt: { gte: since } } }),
        prisma.accPeriod.findUnique({ where: { tenantId_year: { tenantId: ctx.tenantId, year } } }),
        prisma.accTaxCalendar.findMany({
          where: { tenantId: ctx.tenantId, filed: false, dueDate: { lte: new Date(Date.now() + 10 * 86400000) } },
          orderBy: { dueDate: 'asc' },
          take: 8,
        }),
        prisma.accInvoice.findMany({
          where: { tenantId: ctx.tenantId, kind: 'SALE', status: 'POSTED', dueDate: { lt: new Date() } },
          include: { partner: true, allocations: true },
          take: 10,
        }),
        prisma.accAsset.count({ where: { tenantId: ctx.tenantId, soldAt: null } }),
        prisma.accCheck.findMany({
          where: { tenantId: ctx.tenantId, dueDate: { lte: new Date(Date.now() + 7 * 86400000) }, status: { in: ['PORTFOLIO', 'COLLECTION'] } },
          take: 10,
        }),
      ])
      const tb = await trialBalance(ctx.tenantId)
      const cash = tb.find((r) => r.code === '100')?.balance || 0
      const bank = tb.find((r) => r.code === '102')?.balance || 0
      const ar = tb.find((r) => r.code === '120')?.balance || 0
      const ap = tb.find((r) => r.code === '320')?.balance || 0
      return NextResponse.json({ vouchersToday, openPeriod, dueTaxes, overdue, assets, checks, cash, bank, ar, ap })
    }
    if (action === 'trial') {
      const from = req.nextUrl.searchParams.get('from')
      const to = req.nextUrl.searchParams.get('to')
      const rows = await trialBalance(ctx.tenantId, from ? new Date(from) : undefined, to ? new Date(to) : undefined)
      return NextResponse.json({ rows })
    }
    if (action === 'ledger') {
      const code = req.nextUrl.searchParams.get('code') || '100'
      const from = req.nextUrl.searchParams.get('from')
      const to = req.nextUrl.searchParams.get('to')
      const rows = await ledger(ctx.tenantId, code, from ? new Date(from) : undefined, to ? new Date(to) : undefined)
      return NextResponse.json({ rows })
    }
    if (action === 'statements') {
      return NextResponse.json(await statements(ctx.tenantId, year))
    }
    if (action === 'cash') {
      const rows = await prisma.accCashAccount.findMany({ where: { tenantId: ctx.tenantId } })
      return NextResponse.json({ rows })
    }
    if (action === 'checks') {
      const rows = await prisma.accCheck.findMany({ where: { tenantId: ctx.tenantId }, orderBy: { dueDate: 'asc' } })
      return NextResponse.json({ rows })
    }
    if (action === 'assets') {
      const rows = await prisma.accAsset.findMany({ where: { tenantId: ctx.tenantId } })
      return NextResponse.json({ rows })
    }
    if (action === 'payroll') {
      const employees = await prisma.accEmployee.findMany({ where: { tenantId: ctx.tenantId }, include: { payrolls: { take: 6, orderBy: { period: 'desc' } } } })
      return NextResponse.json({ employees })
    }
    if (action === 'fx') {
      const rows = await prisma.accFxRate.findMany({ where: { tenantId: ctx.tenantId }, orderBy: { date: 'desc' }, take: 80 })
      return NextResponse.json({ rows })
    }
    if (action === 'tax') {
      const cal = await prisma.accTaxCalendar.findMany({ where: { tenantId: ctx.tenantId, year }, orderBy: { dueDate: 'asc' } })
      const invoices = await prisma.accInvoice.findMany({
        where: { tenantId: ctx.tenantId, date: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } },
      })
      const kdvOut = invoices.filter((i) => i.kind === 'SALE').reduce((s, i) => s + i.vatAmount, 0)
      const kdvIn = invoices.filter((i) => i.kind === 'PURCHASE').reduce((s, i) => s + i.vatAmount, 0)
      const ba = invoices
        .filter((i) => i.kind === 'PURCHASE')
        .reduce((m: Record<string, number>, i) => {
          m[i.partnerId] = (m[i.partnerId] || 0) + i.total
          return m
        }, {})
      const bs = invoices
        .filter((i) => i.kind === 'SALE')
        .reduce((m: Record<string, number>, i) => {
          m[i.partnerId] = (m[i.partnerId] || 0) + i.total
          return m
        }, {})
      return NextResponse.json({ cal, kdvOut, kdvIn, carry: Math.max(0, kdvIn - kdvOut), ba, bs })
    }
    if (action === 'inbox') {
      const rows = await prisma.accInbox.findMany({ where: { tenantId: ctx.tenantId }, orderBy: { createdAt: 'desc' } })
      return NextResponse.json({ rows })
    }
    if (action === 'settings') {
      const setting = await prisma.accSetting.findUnique({ where: { tenantId: ctx.tenantId } })
      const mappings = await prisma.accMapping.findMany({ where: { tenantId: ctx.tenantId } })
      const audits = await prisma.auditLog.findMany({
        where: { tenantId: ctx.tenantId, entity: { startsWith: 'Acc' } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      })
      return NextResponse.json({ setting, mappings, audits })
    }
    if (action === 'bank') {
      const statementsRows = await prisma.accBankStatement.findMany({
        where: { tenantId: ctx.tenantId },
        include: { lines: true },
        orderBy: { importedAt: 'desc' },
        take: 10,
      })
      return NextResponse.json({ statements: statementsRows })
    }
    if (action === 'aging') {
      const invoices = await prisma.accInvoice.findMany({
        where: { tenantId: ctx.tenantId, kind: 'SALE', status: 'POSTED' },
        include: { partner: true, allocations: true },
      })
      const now = Date.now()
      const buckets = { d0: 0, d30: 0, d60: 0, d90: 0, d90p: 0 }
      const rows = invoices.map((i) => {
        const paid = i.allocations.reduce((s, a) => s + a.amount, 0)
        const open = i.total - paid
        const days = i.dueDate ? Math.floor((now - i.dueDate.getTime()) / 86400000) : 0
        if (days <= 0) buckets.d0 += open
        else if (days <= 30) buckets.d30 += open
        else if (days <= 60) buckets.d60 += open
        else if (days <= 90) buckets.d90 += open
        else buckets.d90p += open
        return { partner: i.partner.title, number: i.number, open, days }
      })
      return NextResponse.json({ buckets, rows })
    }
    if (action === 'budget') {
      const rows = await prisma.accBudget.findMany({ where: { tenantId: ctx.tenantId, year } })
      return NextResponse.json({ rows })
    }
    return NextResponse.json({ error: 'Bilinmeyen' }, { status: 400 })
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
    const a = body.action

    if (a === 'cash') {
      await prisma.accCashAccount.create({
        data: {
          tenantId: ctx.tenantId,
          kind: body.kind || 'CASH',
          name: body.name,
          accountCode: body.accountCode,
          currency: body.currency || 'TRY',
          iban: body.iban || '',
          bankName: body.bankName || '',
          posCommissionRate: Number(body.posCommissionRate) || 0,
        },
      })
      return NextResponse.json({ success: true })
    }
    if (a === 'transfer') {
      const v = await postVoucher({
        tenantId: ctx.tenantId,
        date: new Date(),
        type: 'MAHSUP',
        description: body.description || 'Virman',
        source: 'TRANSFER',
        userId: ctx.userId,
        lines: [
          { accountCode: body.toCode, debit: Number(body.amount) },
          { accountCode: body.fromCode, credit: Number(body.amount) },
        ],
      })
      return NextResponse.json({ success: true, voucher: v })
    }
    if (a === 'receipt') {
      const event = body.kind === 'PAYMENT' ? 'PAYMENT' : 'COLLECTION'
      const v = await postFromMapping(ctx.tenantId, event, Number(body.amount), 0, {
        description: body.description || event,
        partnerId: body.partnerId,
        source: event,
        userId: ctx.userId,
      })
      if (body.invoiceId) {
        await prisma.accAllocation.create({
          data: { invoiceId: body.invoiceId, voucherId: v.id, amount: Number(body.amount) },
        })
      }
      return NextResponse.json({ success: true, voucher: v })
    }
    if (a === 'bank-import') {
      const cashId = body.cashId
      const text = String(body.csv || '')
      const st = await prisma.accBankStatement.create({
        data: { tenantId: ctx.tenantId, cashId, source: body.source || 'CSV' },
      })
      const lines = text.split(/\r?\n/).slice(1).filter(Boolean)
      for (const line of lines) {
        const parts = line.split(/[;,]/)
        const date = new Date(parts[0] || Date.now())
        const amount = Number(String(parts[1] || '0').replace(',', '.'))
        const description = parts[2] || ''
        const ref = parts[3] || ''
        const created = await prisma.accBankLine.create({
          data: { statementId: st.id, date, amount, description, ref },
        })
        if (body.autoMatch && amount) {
          const cash = await prisma.accCashAccount.findFirst({ where: { id: cashId, tenantId: ctx.tenantId } })
          if (cash) {
            const v = await postVoucher({
              tenantId: ctx.tenantId,
              date,
              type: amount > 0 ? 'TAHSILAT' : 'TEDIYE',
              description: description || 'Banka ekstresi',
              source: 'BANK',
              sourceId: created.id,
              userId: ctx.userId,
              lines:
                amount > 0
                  ? [
                      { accountCode: cash.accountCode, debit: Math.abs(amount) },
                      { accountCode: '120', credit: Math.abs(amount) },
                    ]
                  : [
                      { accountCode: '320', debit: Math.abs(amount) },
                      { accountCode: cash.accountCode, credit: Math.abs(amount) },
                    ],
            })
            await prisma.accBankLine.update({ where: { id: created.id }, data: { matchedVoucherId: v.id } })
          }
        }
      }
      return NextResponse.json({ success: true, imported: lines.length })
    }
    if (a === 'check') {
      const row = await prisma.accCheck.create({
        data: {
          tenantId: ctx.tenantId,
          kind: body.kind || 'RECEIVABLE',
          instrument: body.instrument || 'CHECK',
          partnerId: body.partnerId,
          amount: Number(body.amount),
          dueDate: new Date(body.dueDate),
          number: body.number,
          note: body.note || '',
        },
      })
      const mapEvent = body.kind === 'PAYABLE' ? 'PAYMENT' : 'CHECK_RECEIVE'
      try {
        const v = await postFromMapping(ctx.tenantId, mapEvent, Number(body.amount), 0, {
          description: `Çek ${row.number}`,
          partnerId: body.partnerId,
          source: 'CHECK',
          sourceId: row.id,
          userId: ctx.userId,
        })
        await prisma.accCheck.update({ where: { id: row.id }, data: { voucherId: v.id } })
      } catch {
        /* mapping */
      }
      return NextResponse.json({ success: true, check: row })
    }
    if (a === 'check-status') {
      const row = await prisma.accCheck.findFirst({ where: { id: body.id, tenantId: ctx.tenantId } })
      if (!row) return NextResponse.json({ error: 'Çek yok' }, { status: 404 })
      const event = body.status === 'BOUNCED' ? 'CHECK_BOUNCE' : 'COLLECTION'
      try {
        await postFromMapping(ctx.tenantId, event, row.amount, 0, {
          description: `Çek ${row.number} ${body.status}`,
          partnerId: row.partnerId || undefined,
          source: 'CHECK',
          sourceId: row.id,
          userId: ctx.userId,
        })
      } catch {
        /* */
      }
      await prisma.accCheck.update({ where: { id: row.id }, data: { status: body.status } })
      return NextResponse.json({ success: true })
    }
    if (a === 'asset') {
      await prisma.accAsset.create({
        data: {
          tenantId: ctx.tenantId,
          name: body.name,
          purchaseDate: new Date(body.purchaseDate),
          cost: Number(body.cost),
          usefulLifeMonths: Number(body.usefulLifeMonths) || 60,
          method: body.method || 'STRAIGHT',
          accountCode: body.accountCode || '255',
          accumCode: body.accumCode || '257',
          residual: Number(body.residual) || 0,
        },
      })
      return NextResponse.json({ success: true })
    }
    if (a === 'depreciate') {
      const assets = await prisma.accAsset.findMany({ where: { tenantId: ctx.tenantId, soldAt: null } })
      let n = 0
      for (const asset of assets) {
        const base = (asset.revaluedAmount || asset.cost) - asset.residual
        let month = base / asset.usefulLifeMonths
        if (asset.method === 'DECLINING') month = ((asset.cost - asset.accumulated) * 2) / (asset.usefulLifeMonths / 12) / 12
        month = Math.min(month, asset.cost - asset.accumulated)
        if (month <= 0) continue
        await postVoucher({
          tenantId: ctx.tenantId,
          date: new Date(),
          type: 'MAHSUP',
          description: `Amortisman ${asset.name}`,
          source: 'DEPRECIATION',
          sourceId: asset.id,
          userId: ctx.userId,
          lines: [
            { accountCode: '770', debit: Math.round(month * 100) / 100 },
            { accountCode: asset.accumCode, credit: Math.round(month * 100) / 100 },
          ],
        })
        await prisma.accAsset.update({ where: { id: asset.id }, data: { accumulated: { increment: month } } })
        n++
      }
      return NextResponse.json({ success: true, count: n })
    }
    if (a === 'asset-sell') {
      const asset = await prisma.accAsset.findFirst({ where: { id: body.id, tenantId: ctx.tenantId } })
      if (!asset) return NextResponse.json({ error: 'Kıymet yok' }, { status: 404 })
      const sale = Number(body.saleAmount)
      const book = asset.cost - asset.accumulated
      const gain = sale - book
      const lines = [
        { accountCode: '100', debit: sale, description: 'Satış tahsilatı' },
        { accountCode: asset.accumCode, debit: asset.accumulated, description: 'Birikmiş amortisman' },
        { accountCode: asset.accountCode, credit: asset.cost, description: 'Kıymet çıkışı' },
      ]
      if (gain >= 0) lines.push({ accountCode: '649', credit: gain, description: 'Satış kârı' })
      else lines.push({ accountCode: '689', debit: Math.abs(gain), description: 'Satış zararı' })
      await postVoucher({
        tenantId: ctx.tenantId,
        date: new Date(),
        type: 'MAHSUP',
        description: `Sabit kıymet satış ${asset.name}`,
        source: 'ASSET_SALE',
        userId: ctx.userId,
        lines,
      })
      await prisma.accAsset.update({ where: { id: asset.id }, data: { soldAt: new Date(), saleAmount: sale } })
      return NextResponse.json({ success: true, gain })
    }
    if (a === 'employee') {
      await prisma.accEmployee.create({
        data: {
          tenantId: ctx.tenantId,
          name: body.name,
          tckn: body.tckn || '',
          sgkNo: body.sgkNo || '',
          salary: Number(body.salary) || 0,
          leaveDays: Number(body.leaveDays) || 14,
        },
      })
      return NextResponse.json({ success: true })
    }
    if (a === 'payroll') {
      const emp = await prisma.accEmployee.findFirst({ where: { id: body.employeeId, tenantId: ctx.tenantId } })
      if (!emp) return NextResponse.json({ error: 'Personel yok' }, { status: 404 })
      const gross = Number(body.gross ?? emp.salary)
      const sgkEmployee = Math.round(gross * 0.14 * 100) / 100
      const sgkEmployer = Math.round(gross * 0.2075 * 100) / 100
      const stamp = Math.round(gross * 0.00759 * 100) / 100
      const taxable = gross - sgkEmployee
      const incomeTax = Math.round(taxable * 0.15 * 100) / 100
      const net = Math.round((gross - sgkEmployee - incomeTax - stamp) * 100) / 100
      const v = await postVoucher({
        tenantId: ctx.tenantId,
        date: new Date(),
        type: 'MAHSUP',
        description: `Bordro ${body.period} ${emp.name}`,
        source: 'PAYROLL',
        userId: ctx.userId,
        lines: [
          { accountCode: '770', debit: gross + sgkEmployer },
          { accountCode: '360', credit: incomeTax + stamp },
          { accountCode: '361', credit: sgkEmployee + sgkEmployer },
          { accountCode: '335', credit: net },
        ],
      })
      await prisma.accPayroll.create({
        data: {
          tenantId: ctx.tenantId,
          employeeId: emp.id,
          period: body.period,
          gross,
          sgkEmployee,
          sgkEmployer,
          incomeTax,
          stamp,
          net,
          voucherId: v.id,
        },
      })
      return NextResponse.json({ success: true, net, voucher: v })
    }
    if (a === 'close-period') {
      const r = await closePeriod(ctx.tenantId, Number(body.year), ctx.userId)
      return NextResponse.json({ success: true, ...r })
    }
    if (a === 'opening') {
      const v = await openingVoucher(ctx.tenantId, Number(body.year), ctx.userId)
      return NextResponse.json({ success: true, voucher: v })
    }
    if (a === 'fx-pull') {
      const n = await pullTcmb(ctx.tenantId)
      return NextResponse.json({ success: true, count: n })
    }
    if (a === 'fx-revalue') {
      const code = body.accountCode || '102'
      const currency = body.currency || 'USD'
      const acc = await prisma.accAccount.findUnique({ where: { tenantId_code: { tenantId: ctx.tenantId, code } } })
      const latest = await prisma.accFxRate.findFirst({
        where: { tenantId: ctx.tenantId, currency },
        orderBy: { date: 'desc' },
      })
      if (!acc || !latest) return NextResponse.json({ error: 'Hesap veya kur yok' }, { status: 400 })
      const agg = await prisma.accLine.aggregate({
        where: { accountId: acc.id, voucher: { tenantId: ctx.tenantId, status: 'POSTED' } },
        _sum: { debit: true, credit: true, fxDebit: true, fxCredit: true },
      })
      const tryBal = (agg._sum.debit || 0) - (agg._sum.credit || 0)
      const fxBal = (agg._sum.fxDebit || 0) - (agg._sum.fxCredit || 0)
      const should = fxBal * latest.selling
      const diff = Math.round((should - tryBal) * 100) / 100
      if (Math.abs(diff) < 0.01) return NextResponse.json({ success: true, diff: 0 })
      const v = await postVoucher({
        tenantId: ctx.tenantId,
        date: new Date(),
        type: 'MAHSUP',
        description: `Kur değerleme ${currency}`,
        source: 'FX',
        userId: ctx.userId,
        lines:
          diff > 0
            ? [
                { accountCode: code, debit: diff },
                { accountCode: '646', credit: diff },
              ]
            : [
                { accountCode: '656', debit: Math.abs(diff) },
                { accountCode: code, credit: Math.abs(diff) },
              ],
      })
      return NextResponse.json({ success: true, diff, voucher: v })
    }
    if (a === 'edefter') {
      const year = Number(body.year)
      const month = Number(body.month)
      const from = new Date(year, month - 1, 1)
      const to = new Date(year, month, 0, 23, 59, 59)
      const vouchers = await prisma.accVoucher.findMany({
        where: { tenantId: ctx.tenantId, status: 'POSTED', date: { gte: from, lte: to } },
        include: { lines: { include: { account: true } } },
        orderBy: [{ date: 'asc' }, { number: 'asc' }],
      })
      const rows = vouchers.flatMap((v) =>
        v.lines.map((l) => ({
          date: v.date.toISOString().slice(0, 10),
          no: `${v.type}-${v.number}`,
          code: l.account.code,
          debit: l.debit,
          credit: l.credit,
          desc: v.description,
        }))
      )
      const tenant = await prisma.tenant.findUnique({ where: { id: ctx.tenantId } })
      const xml = xbrlGl({ firm: tenant?.slug || ctx.tenantId, year, month, kind: body.kind || 'YEVMIYE', rows })
      const hash = beratHash(xml)
      const row = await prisma.accEdefter.upsert({
        where: {
          tenantId_periodYear_periodMonth_kind: {
            tenantId: ctx.tenantId,
            periodYear: year,
            periodMonth: month,
            kind: body.kind || 'YEVMIYE',
          },
        },
        update: { xbrl: xml, beratHash: hash, status: 'READY' },
        create: {
          tenantId: ctx.tenantId,
          periodYear: year,
          periodMonth: month,
          kind: body.kind || 'YEVMIYE',
          xbrl: xml,
          beratHash: hash,
          status: 'READY',
        },
      })
      return NextResponse.json({ success: true, id: row.id, beratHash: hash, bytes: xml.length })
    }
    if (a === 'settings') {
      await prisma.accSetting.upsert({
        where: { tenantId: ctx.tenantId },
        update: {
          allowedIps: body.allowedIps || '',
          requireApproval: Boolean(body.requireApproval),
          approvalThreshold: Number(body.approvalThreshold) || 0,
          gibIntegrator: body.gibIntegrator || '',
          archiveYears: Number(body.archiveYears) || 10,
        },
        create: {
          tenantId: ctx.tenantId,
          allowedIps: body.allowedIps || '',
          requireApproval: Boolean(body.requireApproval),
          approvalThreshold: Number(body.approvalThreshold) || 0,
          gibIntegrator: body.gibIntegrator || '',
        },
      })
      if (Array.isArray(body.mappings)) {
        for (const m of body.mappings) {
          await prisma.accMapping.upsert({
            where: { tenantId_event: { tenantId: ctx.tenantId, event: m.event } },
            update: { debitCode: m.debitCode, creditCode: m.creditCode, vatCode: m.vatCode || '' },
            create: { tenantId: ctx.tenantId, event: m.event, debitCode: m.debitCode, creditCode: m.creditCode, vatCode: m.vatCode || '' },
          })
        }
      }
      return NextResponse.json({ success: true })
    }
    if (a === 'inbox') {
      await prisma.accInbox.create({
        data: {
          tenantId: ctx.tenantId,
          title: body.title,
          body: body.body || '',
          fileUrl: body.fileUrl || '',
          fromRole: body.fromRole || 'CUSTOMER',
        },
      })
      return NextResponse.json({ success: true })
    }
    if (a === 'inbox-status') {
      await prisma.accInbox.updateMany({ where: { id: body.id, tenantId: ctx.tenantId }, data: { status: body.status } })
      return NextResponse.json({ success: true })
    }
    if (a === 'tax-filed') {
      await prisma.accTaxCalendar.updateMany({ where: { id: body.id, tenantId: ctx.tenantId }, data: { filed: true } })
      return NextResponse.json({ success: true })
    }
    if (a === 'budget') {
      await prisma.accBudget.upsert({
        where: {
          tenantId_year_accountCode_month: {
            tenantId: ctx.tenantId,
            year: Number(body.year),
            accountCode: body.accountCode,
            month: Number(body.month),
          },
        },
        update: { amount: Number(body.amount) },
        create: {
          tenantId: ctx.tenantId,
          year: Number(body.year),
          accountCode: body.accountCode,
          month: Number(body.month),
          amount: Number(body.amount),
        },
      })
      return NextResponse.json({ success: true })
    }
    if (a === 'import-vouchers') {
      const csv = String(body.csv || '')
      const lines = csv.split(/\r?\n/).slice(1).filter(Boolean)
      let n = 0
      for (const line of lines) {
        const [date, type, desc, code, debit, credit] = line.split(/[;,]/)
        if (!code) continue
        try {
          await postVoucher({
            tenantId: ctx.tenantId,
            date: new Date(date),
            type: (type || 'MAHSUP') as 'MAHSUP',
            description: desc || 'Aktarım',
            source: 'IMPORT',
            userId: ctx.userId,
            lines: [
              { accountCode: code.trim(), debit: Number(debit) || 0, credit: Number(credit) || 0 },
              {
                accountCode: Number(debit) ? '690' : '690',
                debit: Number(credit) || 0,
                credit: Number(debit) || 0,
              },
            ],
          })
          n++
        } catch {
          /* skip unbalanced single-line until paired - skip */
        }
      }
      return NextResponse.json({ success: true, imported: n })
    }
    if (a === 'copy-coa') {
      const from = String(body.fromTenantId || '')
      if (!from) return NextResponse.json({ error: 'Kaynak firma yok' }, { status: 400 })
      const src = await prisma.accAccount.findMany({ where: { tenantId: from } })
      for (const acc of src) {
        await prisma.accAccount.upsert({
          where: { tenantId_code: { tenantId: ctx.tenantId, code: acc.code } },
          update: { name: acc.name, type: acc.type },
          create: { tenantId: ctx.tenantId, code: acc.code, name: acc.name, type: acc.type, classNo: acc.classNo, isLeaf: acc.isLeaf },
        })
      }
      return NextResponse.json({ success: true, copied: src.length })
    }
    if (a === 'center') {
      await prisma.accCostCenter.create({ data: { tenantId: ctx.tenantId, code: body.code, name: body.name } })
      return NextResponse.json({ success: true })
    }
    void reverseVoucher
    void createHash
    return NextResponse.json({ error: 'Bilinmeyen işlem' }, { status: 400 })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
