import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting, statements } from '@/lib/accounting'
import { formatCurrency } from '@/lib/utils'
import prisma from '@/lib/db'
import { AccForm } from '@/components/accounting/AccForm'

export default async function AccReportsPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const year = Number((await searchParams).year) || new Date().getFullYear()
  const data = await statements(tenant.id, year)
  const budgets = await prisma.accBudget.findMany({ where: { tenantId: tenant.id, year } })
  return (
    <div>
      <h1 className="text-2xl font-bold">Mali tablolar</h1>
      <p className="text-sm text-slate-500">Bilanço, gelir tablosu, mizan, bütçe sapması. Excel/PDF yazdır.</p>
      <form className="mt-2">
        <input name="year" type="number" defaultValue={year} className="rounded border px-2 py-1 text-sm" />
        <button className="ml-2 rounded border px-2 py-1 text-sm">Yıl</button>
        <button type="button" className="ml-2 text-sm underline">
          PDF
        </button>
      </form>
      <section className="mt-4 rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Gelir tablosu</h2>
        <p>Hasılat {formatCurrency(data.incomeStatement.revenue)}</p>
        <p>Gider {formatCurrency(data.incomeStatement.costs)}</p>
        <p className="font-bold">Net {formatCurrency(data.incomeStatement.net)}</p>
        {data.incomeStatement.income.map((r) => (
          <p key={r.code}>
            {r.code} {r.name} {formatCurrency(r.credit - r.debit)}
          </p>
        ))}
      </section>
      <section className="mt-4 rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Bilanço</h2>
        <p>Varlık {formatCurrency(data.balanceSheet.assetTotal)}</p>
        <p>Kaynak + özkaynak {formatCurrency(data.balanceSheet.liabEquityTotal)}</p>
        {data.balanceSheet.assets.map((r) => (
          <p key={r.code}>
            {r.code} {r.name} {formatCurrency(r.balance)}
          </p>
        ))}
      </section>
      <AccForm url="/api/accounting/ops" body={{ action: 'budget', year }} label="Bütçe satırı">
        <input name="accountCode" placeholder="Hesap" className="rounded border px-2 py-2" />
        <input name="month" type="number" min={1} max={12} placeholder="Ay" className="rounded border px-2 py-2" />
        <input name="amount" type="number" step="0.01" placeholder="Tutar" className="rounded border px-2 py-2" />
      </AccForm>
      <p className="mt-2 text-xs text-slate-500">{budgets.length} bütçe satırı</p>
    </div>
  )
}
