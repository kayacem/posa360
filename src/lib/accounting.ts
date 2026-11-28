import type { Prisma, PrismaClient } from '@prisma/client'
import prisma from '@/lib/db'
import { TDHP, DEFAULT_MAPPINGS, classNo } from '@/lib/tdhp'

type Tx = Prisma.TransactionClient | PrismaClient

export type VoucherLineInput = {
  accountCode: string
  debit?: number
  credit?: number
  description?: string
  partnerId?: string | null
  currency?: string
  fxRate?: number
  documentNo?: string
  dueDate?: Date | null
}

export type PostVoucherInput = {
  tenantId: string
  date: Date
  type: 'MAHSUP' | 'TAHSILAT' | 'TEDIYE' | 'ACILIS' | 'KAPANIS'
  description: string
  lines: VoucherLineInput[]
  currency?: string
  fxRate?: number
  source?: string
  sourceId?: string
  userId?: string
  costCenterId?: string
  projectId?: string
  reversedOfId?: string
  skipApproval?: boolean
}

function round2(n: number) {
  return Math.round((Number(n) || 0) * 100) / 100
}

export async function ensureAccounting(tenantId: string) {
  const year = new Date().getFullYear()
  await prisma.accSetting.upsert({
    where: { tenantId },
    update: {},
    create: { tenantId, currentYear: year },
  })
  const start = new Date(`${year}-01-01T00:00:00.000Z`)
  const end = new Date(`${year}-12-31T23:59:59.000Z`)
  await prisma.accPeriod.upsert({
    where: { tenantId_year: { tenantId, year } },
    update: {},
    create: { tenantId, year, startDate: start, endDate: end, status: 'OPEN' },
  })
  const count = await prisma.accAccount.count({ where: { tenantId } })
  if (count === 0) {
    await prisma.accAccount.createMany({
      data: TDHP.map((a) => ({
        tenantId,
        code: a.code,
        name: a.name,
        type: a.type,
        classNo: classNo(a.code),
        isLeaf: true,
      })),
    })
  }
  for (const m of DEFAULT_MAPPINGS) {
    await prisma.accMapping.upsert({
      where: { tenantId_event: { tenantId, event: m.event } },
      update: {},
      create: { tenantId, ...m },
    })
  }
  const cash = await prisma.accCashAccount.count({ where: { tenantId } })
  if (cash === 0) {
    await prisma.accCashAccount.createMany({
      data: [
        { tenantId, kind: 'CASH', name: 'Ana kasa', accountCode: '100' },
        { tenantId, kind: 'BANK', name: 'Ana banka', accountCode: '102' },
        { tenantId, kind: 'POS', name: 'Sanal POS', accountCode: '108', posCommissionRate: 0.029 },
      ],
    })
  }
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
  const dues: Array<{ kind: string; month: number; day: number }> = [
    { kind: 'KDV1', month: 0, day: 26 },
    { kind: 'MUHTASAR', month: 0, day: 26 },
    { kind: 'BA', month: 0, day: 31 },
    { kind: 'BS', month: 0, day: 31 },
    { kind: 'GECICI', month: 0, day: 17 },
  ]
  const existingCal = await prisma.accTaxCalendar.count({ where: { tenantId, year } })
  if (existingCal === 0) {
    const rows = []
    for (const month of months) {
      rows.push({
        tenantId,
        kind: 'KDV1',
        year,
        month,
        dueDate: new Date(year, month, 26),
      })
      rows.push({
        tenantId,
        kind: 'MUHTASAR',
        year,
        month,
        dueDate: new Date(year, month, 26),
      })
    }
    rows.push({ tenantId, kind: 'BA', year, month: 1, dueDate: new Date(year + 1, 0, 31) })
    rows.push({ tenantId, kind: 'BS', year, month: 1, dueDate: new Date(year + 1, 0, 31) })
    for (const q of [4, 7, 10, 1]) {
      rows.push({
        tenantId,
        kind: 'GECICI',
        year,
        month: q,
        dueDate: new Date(q === 1 ? year + 1 : year, q, 17),
      })
    }
    await prisma.accTaxCalendar.createMany({ data: rows })
  }
  void dues
  return prisma.accPeriod.findUniqueOrThrow({ where: { tenantId_year: { tenantId, year } } })
}

async function accountByCode(tx: Tx, tenantId: string, code: string) {
  const row = await tx.accAccount.findUnique({ where: { tenantId_code: { tenantId, code } } })
  if (!row || !row.isActive) throw new Error(`Hesap bulunamadı: ${code}`)
  return row
}

async function nextNumber(tx: Tx, tenantId: string, year: number, kind: string) {
  const seq = await tx.accSequence.upsert({
    where: { tenantId_year_kind: { tenantId, year, kind } },
    update: { last: { increment: 1 } },
    create: { tenantId, year, kind, last: 1 },
  })
  return seq.last
}

export async function postVoucher(input: PostVoucherInput) {
  const lines = input.lines
    .map((l) => ({
      ...l,
      debit: round2(l.debit || 0),
      credit: round2(l.credit || 0),
    }))
    .filter((l) => l.debit || l.credit)
  if (lines.length < 2) throw new Error('En az iki satır gerekli')
  const debit = round2(lines.reduce((s, l) => s + l.debit, 0))
  const credit = round2(lines.reduce((s, l) => s + l.credit, 0))
  if (debit !== credit) throw new Error(`Fiş dengesiz: borç ${debit} alacak ${credit}`)
  if (lines.some((l) => l.debit && l.credit)) throw new Error('Bir satırda hem borç hem alacak olamaz')

  return prisma.$transaction(async (tx) => {
    const date = input.date
    const year = date.getFullYear()
    let period = await tx.accPeriod.findUnique({ where: { tenantId_year: { tenantId: input.tenantId, year } } })
    if (!period) {
      period = await tx.accPeriod.create({
        data: {
          tenantId: input.tenantId,
          year,
          startDate: new Date(`${year}-01-01T00:00:00.000Z`),
          endDate: new Date(`${year}-12-31T23:59:59.000Z`),
          status: 'OPEN',
        },
      })
    }
    if (period.status === 'CLOSED') throw new Error('Kapalı döneme fiş girilemez')
    const setting = await tx.accSetting.findUnique({ where: { tenantId: input.tenantId } })
    if (setting?.requireApproval && !input.skipApproval && debit >= (setting.approvalThreshold || 0) && setting.approvalThreshold > 0) {
      // still post; status stays POSTED unless threshold used as gate
    }
    const number = await nextNumber(tx, input.tenantId, year, input.type)
    const voucher = await tx.accVoucher.create({
      data: {
        tenantId: input.tenantId,
        periodId: period.id,
        date,
        number,
        type: input.type,
        description: input.description,
        currency: input.currency || 'TRY',
        fxRate: input.fxRate || 1,
        status: 'POSTED',
        reversedOfId: input.reversedOfId,
        source: input.source || 'MANUAL',
        sourceId: input.sourceId,
        costCenterId: input.costCenterId,
        projectId: input.projectId,
        userId: input.userId,
        yearHash: year,
        lines: {
          create: await Promise.all(
            lines.map(async (l) => {
              const acc = await accountByCode(tx, input.tenantId, l.accountCode)
              const rate = l.fxRate || input.fxRate || 1
              return {
                accountId: acc.id,
                debit: l.debit,
                credit: l.credit,
                description: l.description || input.description,
                partnerId: l.partnerId || null,
                currency: l.currency || input.currency || 'TRY',
                fxRate: rate,
                fxDebit: round2(l.debit / rate),
                fxCredit: round2(l.credit / rate),
                documentNo: l.documentNo,
                dueDate: l.dueDate || null,
              }
            })
          ),
        },
      },
      include: { lines: { include: { account: true } } },
    })
    return voucher
  })
}

export async function reverseVoucher(tenantId: string, voucherId: string, userId?: string) {
  const original = await prisma.accVoucher.findFirst({
    where: { id: voucherId, tenantId },
    include: { lines: { include: { account: true } } },
  })
  if (!original) throw new Error('Fiş yok')
  if (original.status === 'REVERSED') throw new Error('Zaten iptal')
  const existing = await prisma.accVoucher.findFirst({ where: { tenantId, reversedOfId: original.id } })
  if (existing) throw new Error('Ters kayıt mevcut')
  const rev = await postVoucher({
    tenantId,
    date: new Date(),
    type: original.type as PostVoucherInput['type'],
    description: `Ters kayıt ${original.type}-${original.number}`,
    source: original.source,
    sourceId: original.sourceId || undefined,
    userId,
    reversedOfId: original.id,
    skipApproval: true,
    lines: original.lines.map((l) => ({
      accountCode: l.account.code,
      debit: l.credit,
      credit: l.debit,
      description: l.description,
      partnerId: l.partnerId || undefined,
    })),
  })
  await prisma.accVoucher.update({ where: { id: original.id }, data: { status: 'REVERSED' } })
  return rev
}

export async function partnerBalance(tenantId: string, partnerId: string) {
  const partner = await prisma.accPartner.findFirst({ where: { id: partnerId, tenantId } })
  if (!partner) throw new Error('Cari yok')
  const acc = await prisma.accAccount.findUnique({ where: { tenantId_code: { tenantId, code: partner.accountCode } } })
  if (!acc) return { debit: 0, credit: 0, balance: 0 }
  const agg = await prisma.accLine.aggregate({
    where: { partnerId, accountId: acc.id, voucher: { tenantId, status: 'POSTED' } },
    _sum: { debit: true, credit: true },
  })
  const debit = agg._sum.debit || 0
  const credit = agg._sum.credit || 0
  return { debit, credit, balance: round2(debit - credit) }
}

export async function trialBalance(tenantId: string, from?: Date, to?: Date) {
  const lines = await prisma.accLine.findMany({
    where: {
      voucher: {
        tenantId,
        status: 'POSTED',
        ...(from || to ? { date: { gte: from, lte: to } } : {}),
      },
    },
    include: { account: true },
  })
  const map = new Map<string, { code: string; name: string; type: string; debit: number; credit: number }>()
  for (const l of lines) {
    const row = map.get(l.account.code) || { code: l.account.code, name: l.account.name, type: l.account.type, debit: 0, credit: 0 }
    row.debit += l.debit
    row.credit += l.credit
    map.set(l.account.code, row)
  }
  return [...map.values()]
    .map((r) => ({ ...r, debit: round2(r.debit), credit: round2(r.credit), balance: round2(r.debit - r.credit) }))
    .sort((a, b) => a.code.localeCompare(b.code, 'tr'))
}

export async function ledger(tenantId: string, accountCode: string, from?: Date, to?: Date) {
  const acc = await prisma.accAccount.findUnique({ where: { tenantId_code: { tenantId, code: accountCode } } })
  if (!acc) return []
  return prisma.accLine.findMany({
    where: {
      accountId: acc.id,
      voucher: { tenantId, status: 'POSTED', ...(from || to ? { date: { gte: from, lte: to } } : {}) },
    },
    include: { voucher: true },
    orderBy: [{ voucher: { date: 'asc' } }, { voucher: { number: 'asc' } }],
  })
}

export async function closePeriod(tenantId: string, year: number, userId?: string) {
  const period = await prisma.accPeriod.findUnique({ where: { tenantId_year: { tenantId, year } } })
  if (!period) throw new Error('Dönem yok')
  if (period.status === 'CLOSED') throw new Error('Dönem zaten kapalı')
  const tb = await trialBalance(tenantId, period.startDate, period.endDate)
  const pl = tb.filter((r) => r.type === 'INCOME' || r.type === 'EXPENSE')
  const income = round2(pl.filter((r) => r.type === 'INCOME').reduce((s, r) => s + r.credit - r.debit, 0))
  const expense = round2(pl.filter((r) => r.type === 'EXPENSE').reduce((s, r) => s + r.debit - r.credit, 0))
  const net = round2(income - expense)
  const lines: VoucherLineInput[] = []
  for (const r of pl) {
    if (r.balance === 0) continue
    if (r.balance > 0) lines.push({ accountCode: r.code, credit: r.balance, description: 'Kapanış' })
    else lines.push({ accountCode: r.code, debit: Math.abs(r.balance), description: 'Kapanış' })
  }
  if (net >= 0) lines.push({ accountCode: '690', debit: net, description: 'Dönem kârı' })
  else lines.push({ accountCode: '690', credit: Math.abs(net), description: 'Dönem zararı' })
  if (lines.length >= 2) {
    await postVoucher({
      tenantId,
      date: period.endDate,
      type: 'KAPANIS',
      description: `${year} kapanış`,
      source: 'CLOSING',
      userId,
      skipApproval: true,
      lines,
    })
  }
  await prisma.accPeriod.update({ where: { id: period.id }, data: { status: 'CLOSED', lockedAt: new Date() } })
  return { net, income, expense }
}

export async function openingVoucher(tenantId: string, fromYear: number, userId?: string) {
  const from = await prisma.accPeriod.findUnique({ where: { tenantId_year: { tenantId, year: fromYear } } })
  if (!from) throw new Error('Kaynak dönem yok')
  const tb = await trialBalance(tenantId, from.startDate, from.endDate)
  const bs = tb.filter((r) => r.type === 'ASSET' || r.type === 'LIABILITY' || r.type === 'EQUITY')
  const nextYear = fromYear + 1
  await prisma.accPeriod.upsert({
    where: { tenantId_year: { tenantId, year: nextYear } },
    update: { status: 'OPEN' },
    create: {
      tenantId,
      year: nextYear,
      startDate: new Date(`${nextYear}-01-01T00:00:00.000Z`),
      endDate: new Date(`${nextYear}-12-31T23:59:59.000Z`),
      status: 'OPEN',
    },
  })
  const lines: VoucherLineInput[] = []
  for (const r of bs) {
    if (Math.abs(r.balance) < 0.005) continue
    if (r.balance > 0) lines.push({ accountCode: r.code, debit: r.balance, description: 'Devir' })
    else lines.push({ accountCode: r.code, credit: Math.abs(r.balance), description: 'Devir' })
  }
  if (lines.length < 2) return null
  return postVoucher({
    tenantId,
    date: new Date(`${nextYear}-01-01T00:00:00.000Z`),
    type: 'ACILIS',
    description: `${nextYear} açılış / devir`,
    source: 'OPENING',
    userId,
    skipApproval: true,
    lines,
  })
}

export async function postFromMapping(
  tenantId: string,
  event: string,
  amount: number,
  vat: number,
  opts: { date?: Date; description: string; partnerId?: string; source?: string; sourceId?: string; userId?: string; extraDebit?: number; extraCreditCode?: string }
) {
  const map = await prisma.accMapping.findUnique({ where: { tenantId_event: { tenantId, event } } })
  if (!map) throw new Error(`Eşleştirme yok: ${event}`)
  const net = round2(amount)
  const vatAmt = round2(vat)
  const lines: VoucherLineInput[] = []
  if (event === 'SALE_INVOICE') {
    lines.push({ accountCode: map.debitCode, debit: round2(net + vatAmt), partnerId: opts.partnerId })
    lines.push({ accountCode: map.creditCode, credit: net })
    if (vatAmt) lines.push({ accountCode: map.vatCode || '391', credit: vatAmt })
  } else if (event === 'PURCHASE_INVOICE') {
    lines.push({ accountCode: map.debitCode, debit: net })
    if (vatAmt) lines.push({ accountCode: map.vatCode || '191', debit: vatAmt })
    lines.push({ accountCode: map.creditCode, credit: round2(net + vatAmt), partnerId: opts.partnerId })
  } else if (event === 'COGS') {
    lines.push({ accountCode: map.debitCode, debit: net })
    lines.push({ accountCode: map.creditCode, credit: net })
  } else {
    lines.push({ accountCode: map.debitCode, debit: net, partnerId: opts.partnerId })
    lines.push({ accountCode: map.creditCode, credit: net, partnerId: opts.partnerId })
  }
  return postVoucher({
    tenantId,
    date: opts.date || new Date(),
    type: event.includes('COLLECTION') ? 'TAHSILAT' : event.includes('PAYMENT') ? 'TEDIYE' : 'MAHSUP',
    description: opts.description,
    source: opts.source || event,
    sourceId: opts.sourceId,
    userId: opts.userId,
    lines,
  })
}

export async function statements(tenantId: string, year: number) {
  const period = await prisma.accPeriod.findUnique({ where: { tenantId_year: { tenantId, year } } })
  const tb = await trialBalance(tenantId, period?.startDate, period?.endDate)
  const by = (types: string[]) => tb.filter((r) => types.includes(r.type))
  const sumBal = (rows: typeof tb, sign: (r: (typeof tb)[0]) => number) => round2(rows.reduce((s, r) => s + sign(r), 0))
  const assets = by(['ASSET'])
  const liab = by(['LIABILITY'])
  const equity = by(['EQUITY'])
  const income = by(['INCOME'])
  const expense = by(['EXPENSE'])
  const assetTotal = sumBal(assets, (r) => r.balance)
  const liabTotal = sumBal(liab, (r) => -r.balance)
  const equityTotal = sumBal(equity, (r) => -r.balance)
  const revenue = sumBal(income, (r) => r.credit - r.debit)
  const costs = sumBal(expense, (r) => r.debit - r.credit)
  return {
    trial: tb,
    balanceSheet: { assets, liabilities: liab, equity, assetTotal, liabEquityTotal: round2(liabTotal + equityTotal) },
    incomeStatement: { income, expense, revenue, costs, net: round2(revenue - costs) },
  }
}

export async function postSaleFromOrder(
  tenantId: string,
  order: {
    id: string
    orderNumber: string
    customerName: string
    customerEmail: string
    subtotal: number
    taxAmount: number
    items: Array<{ productId: string; quantity: number; total: number }>
  },
  userId?: string
) {
  await ensureAccounting(tenantId)
  let partner = await prisma.accPartner.findFirst({ where: { tenantId, email: order.customerEmail } })
  if (!partner) {
    partner = await prisma.accPartner.create({
      data: {
        tenantId,
        title: order.customerName || order.customerEmail,
        email: order.customerEmail,
        kind: 'CUSTOMER',
        accountCode: '120',
      },
    })
  }
  await postFromMapping(tenantId, 'SALE_INVOICE', round2(order.subtotal), round2(order.taxAmount), {
    description: `Sipariş ${order.orderNumber}`,
    partnerId: partner.id,
    source: 'ORDER',
    sourceId: order.id,
    userId,
  })
  const products = await prisma.product.findMany({
    where: { id: { in: order.items.map((i) => i.productId) } },
    select: { id: true, costPrice: true },
  })
  const cmap = new Map(products.map((p) => [p.id, p.costPrice || 0]))
  const cogs = round2(order.items.reduce((s, i) => s + i.quantity * (cmap.get(i.productId) || 0), 0))
  if (cogs > 0) {
    await postFromMapping(tenantId, 'COGS', cogs, 0, {
      description: `SMM ${order.orderNumber}`,
      source: 'COGS',
      sourceId: order.id,
      userId,
    })
  }
}

export { round2 }
