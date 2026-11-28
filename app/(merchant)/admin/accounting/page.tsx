import Link from 'next/link'
import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting, trialBalance } from '@/lib/accounting'
import { formatCurrency, formatDate } from '@/lib/utils'
import prisma from '@/lib/db'

export default async function AccountingHome() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const year = new Date().getFullYear()
  const since = new Date(Date.now() - 86400000)
  const [period, today, dueTaxes, checks, tb] = await Promise.all([
    prisma.accPeriod.findUnique({ where: { tenantId_year: { tenantId: tenant.id, year } } }),
    prisma.accVoucher.count({ where: { tenantId: tenant.id, createdAt: { gte: since } } }),
    prisma.accTaxCalendar.findMany({
      where: { tenantId: tenant.id, filed: false, dueDate: { lte: new Date(Date.now() + 10 * 86400000) } },
      orderBy: { dueDate: 'asc' },
      take: 6,
    }),
    prisma.accCheck.findMany({
      where: { tenantId: tenant.id, dueDate: { lte: new Date(Date.now() + 7 * 86400000) }, status: { in: ['PORTFOLIO', 'COLLECTION'] } },
      take: 6,
    }),
    trialBalance(tenant.id),
  ])
  const pick = (code: string) => tb.find((r) => r.code === code)?.balance || 0
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Muhasebe özeti</h1>
        <Link href="/admin/accounting/mobile" className="text-sm underline">
          Mobil onay
        </Link>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Dönem {year} · {period?.status === 'OPEN' ? 'açık' : 'kapalı'} · TDHP yüklü · fiş borç=alacak zorunlu
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Kasa', formatCurrency(pick('100'))],
          ['Banka', formatCurrency(pick('102'))],
          ['Alıcılar (120)', formatCurrency(pick('120'))],
          ['Satıcılar (320)', formatCurrency(-pick('320'))],
          ['Bugünkü fiş', String(today)],
          ['Yaklaşan vergi', String(dueTaxes.length)],
          ['Vadesi gelen çek', String(checks.length)],
          ['Hesap sayısı', String(tb.length)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-4">
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border bg-white p-4 text-sm">
          <h2 className="font-semibold">Vergi takvimi</h2>
          {dueTaxes.map((t) => (
            <p key={t.id}>
              {t.kind} · {formatDate(t.dueDate)}
            </p>
          ))}
          {dueTaxes.length === 0 && <p className="text-slate-500">10 gün içinde beyanname yok.</p>}
        </section>
        <section className="rounded-2xl border bg-white p-4 text-sm">
          <h2 className="font-semibold">Çek vadesi</h2>
          {checks.map((c) => (
            <p key={c.id}>
              {c.number} · {formatCurrency(c.amount)} · {formatDate(c.dueDate)}
            </p>
          ))}
          {checks.length === 0 && <p className="text-slate-500">Yaklaşan çek yok.</p>}
        </section>
      </div>
    </div>
  )
}
