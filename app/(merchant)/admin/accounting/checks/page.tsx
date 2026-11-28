import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm, AccButton } from '@/components/accounting/AccForm'
import { formatCurrency, formatDate } from '@/lib/utils'

export default async function ChecksPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const [checks, partners] = await Promise.all([
    prisma.accCheck.findMany({ where: { tenantId: tenant.id }, orderBy: { dueDate: 'asc' } }),
    prisma.accPartner.findMany({ where: { tenantId: tenant.id } }),
  ])
  return (
    <div>
      <h1 className="text-2xl font-bold">Çek ve senet</h1>
      <p className="text-sm text-slate-500">Portföy, ciro, tahsil, teminat, iade, karşılıksız. Her durum fiş üretir.</p>
      <AccForm url="/api/accounting/ops" body={{ action: 'check' }} label="Kayıt">
        <select name="kind" className="rounded border px-2 py-2">
          <option value="RECEIVABLE">Müşteri çeki/senedi</option>
          <option value="PAYABLE">Kendi çekimiz</option>
        </select>
        <select name="instrument" className="rounded border px-2 py-2">
          <option value="CHECK">Çek</option>
          <option value="NOTE">Senet</option>
        </select>
        <select name="partnerId" className="rounded border px-2 py-2">
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <input name="number" required placeholder="Çek no" className="rounded border px-2 py-2" />
        <input name="amount" type="number" step="0.01" required placeholder="Tutar" className="rounded border px-2 py-2" />
        <input name="dueDate" type="date" required className="rounded border px-2 py-2" />
      </AccForm>
      <ul className="mt-4 space-y-2">
        {checks.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between rounded-2xl border bg-white p-3 text-sm">
            <span>
              {c.instrument} {c.number} · {formatCurrency(c.amount)} · {formatDate(c.dueDate)} · {c.status}
            </span>
            <span className="flex gap-1">
              {['ENDORSED', 'COLLECTION', 'COLLATERAL', 'RETURNED', 'BOUNCED', 'PAID'].map((s) => (
                <AccButton key={s} url="/api/accounting/ops" body={{ action: 'check-status', id: c.id, status: s }} label={s} />
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
