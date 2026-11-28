import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm, AccButton } from '@/components/accounting/AccForm'

export default async function EdefterPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const year = new Date().getFullYear()
  const rows = await prisma.accEdefter.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: 'desc' } })
  const period = await prisma.accPeriod.findUnique({ where: { tenantId_year: { tenantId: tenant.id, year } } })
  return (
    <div>
      <h1 className="text-2xl font-bold">e-Defter ve dönem</h1>
      <p className="text-sm text-slate-500">
        Yevmiye/kebir XBRL-GL, berat SHA-256, GİB yükleme kuyruğu. Kapalı döneme fiş yok. Arşiv {10} yıl.
      </p>
      <p className="mt-2 text-sm">Dönem {year}: {period?.status}</p>
      <div className="mt-3 flex gap-2">
        <AccButton url="/api/accounting/ops" body={{ action: 'close-period', year }} label="Dönemi kapat" />
        <AccButton url="/api/accounting/ops" body={{ action: 'opening', year }} label="Sonraki yıla devir" />
      </div>
      <AccForm url="/api/accounting/ops" body={{ action: 'edefter' }} label="XBRL üret">
        <input name="year" type="number" defaultValue={year} className="rounded border px-2 py-2" />
        <input name="month" type="number" min={1} max={12} defaultValue={new Date().getMonth() + 1} className="rounded border px-2 py-2" />
        <select name="kind" className="rounded border px-2 py-2">
          <option value="YEVMIYE">Yevmiye</option>
          <option value="KEBIR">Kebir</option>
        </select>
      </AccForm>
      <ul className="mt-4 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="border-b py-2">
            {r.kind} {r.periodMonth}/{r.periodYear} · {r.status} · berat {r.beratHash.slice(0, 16)}…
          </li>
        ))}
      </ul>
    </div>
  )
}
