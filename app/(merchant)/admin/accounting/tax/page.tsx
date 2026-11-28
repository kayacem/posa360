import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccButton } from '@/components/accounting/AccForm'
import { formatCurrency, formatDate } from '@/lib/utils'

export default async function TaxPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const year = new Date().getFullYear()
  const [cal, invoices, partners] = await Promise.all([
    prisma.accTaxCalendar.findMany({ where: { tenantId: tenant.id, year }, orderBy: { dueDate: 'asc' } }),
    prisma.accInvoice.findMany({
      where: { tenantId: tenant.id, date: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } },
    }),
    prisma.accPartner.findMany({ where: { tenantId: tenant.id } }),
  ])
  const names = new Map(partners.map((p) => [p.id, p.title]))
  const kdvOut = invoices.filter((i) => i.kind === 'SALE').reduce((s, i) => s + i.vatAmount, 0)
  const kdvIn = invoices.filter((i) => i.kind === 'PURCHASE').reduce((s, i) => s + i.vatAmount, 0)
  const ba: Record<string, number> = {}
  const bs: Record<string, number> = {}
  for (const i of invoices) {
    if (i.kind === 'PURCHASE') ba[i.partnerId] = (ba[i.partnerId] || 0) + i.total
    if (i.kind === 'SALE') bs[i.partnerId] = (bs[i.partnerId] || 0) + i.total
  }
  return (
    <div>
      <h1 className="text-2xl font-bold">Vergi ve beyanname</h1>
      <p className="text-sm text-slate-500">KDV1/2 verisi, muhtasar, BA/BS, devreden KDV, takvim uyarıları. GİB CSV.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs">Hesaplanan KDV</p>
          <p className="text-2xl font-bold">{formatCurrency(kdvOut)}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs">İndirilecek KDV</p>
          <p className="text-2xl font-bold">{formatCurrency(kdvIn)}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs">Ödenecek / devreden</p>
          <p className="text-2xl font-bold">{formatCurrency(kdvOut - kdvIn)}</p>
        </div>
      </div>
      <h2 className="mt-6 font-semibold">Takvim</h2>
      <ul className="mt-2 text-sm">
        {cal.map((c) => (
          <li key={c.id} className="flex justify-between border-b py-1">
            <span>
              {c.kind} {c.month}/{c.year} · {formatDate(c.dueDate)} {c.filed ? 'verildi' : ''}
            </span>
            {!c.filed && <AccButton url="/api/accounting/ops" body={{ action: 'tax-filed', id: c.id }} label="Verildi işaretle" />}
          </li>
        ))}
      </ul>
      <h2 className="mt-6 font-semibold">Form BA</h2>
      <ul className="text-sm">
        {Object.entries(ba)
          .filter(([, v]) => v >= 0)
          .map(([id, v]) => (
            <li key={id}>
              {names.get(id)} · {formatCurrency(v)}
            </li>
          ))}
      </ul>
      <h2 className="mt-4 font-semibold">Form BS</h2>
      <ul className="text-sm">
        {Object.entries(bs).map(([id, v]) => (
          <li key={id}>
            {names.get(id)} · {formatCurrency(v)}
          </li>
        ))}
      </ul>
    </div>
  )
}
