import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccButton, AccForm } from '@/components/accounting/AccForm'

export default async function FxPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const rows = await prisma.accFxRate.findMany({ where: { tenantId: tenant.id }, orderBy: { date: 'desc' }, take: 60 })
  return (
    <div>
      <h1 className="text-2xl font-bold">Döviz ve TCMB</h1>
      <p className="text-sm text-slate-500">Günlük alış/satış/efektif. Dönem sonu 646/656 kur farkı fişi.</p>
      <div className="mt-3 flex gap-2">
        <AccButton url="/api/accounting/ops" body={{ action: 'fx-pull' }} label="TCMB kur çek" />
      </div>
      <AccForm url="/api/accounting/ops" body={{ action: 'fx-revalue' }} label="Kur değerle">
        <input name="accountCode" defaultValue="102" className="rounded border px-2 py-2" />
        <input name="currency" defaultValue="USD" className="rounded border px-2 py-2" />
      </AccForm>
      <table className="mt-4 w-full text-sm">
        <thead className="text-left text-xs uppercase text-slate-500">
          <tr>
            <th>Tarih</th>
            <th>Döviz</th>
            <th>Alış</th>
            <th>Satış</th>
            <th>Efektif</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b">
              <td>{r.date.toISOString().slice(0, 10)}</td>
              <td>{r.currency}</td>
              <td>{r.buying}</td>
              <td>{r.selling}</td>
              <td>{r.effectiveSelling}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
