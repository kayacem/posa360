import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm, AccButton } from '@/components/accounting/AccForm'
import { formatCurrency, formatDate } from '@/lib/utils'

export default async function AssetsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const rows = await prisma.accAsset.findMany({ where: { tenantId: tenant.id } })
  return (
    <div>
      <h1 className="text-2xl font-bold">Duran varlık ve amortisman</h1>
      <p className="text-sm text-slate-500">Normal / azalan bakiye. Dönemsel fiş. Satış kâr/zarar. Yeniden değerleme alanı.</p>
      <AccButton url="/api/accounting/ops" body={{ action: 'depreciate' }} label="Bu ay amortisman fişleri" />
      <AccForm url="/api/accounting/ops" body={{ action: 'asset' }} label="Kıymet kartı">
        <input name="name" required placeholder="Ad" className="rounded border px-2 py-2" />
        <input name="purchaseDate" type="date" required className="rounded border px-2 py-2" />
        <input name="cost" type="number" step="0.01" required placeholder="Maliyet" className="rounded border px-2 py-2" />
        <input name="usefulLifeMonths" type="number" defaultValue={60} placeholder="Ömür ay" className="rounded border px-2 py-2" />
        <select name="method" className="rounded border px-2 py-2">
          <option value="STRAIGHT">Doğrusal</option>
          <option value="DECLINING">Azalan bakiyeler</option>
        </select>
        <input name="accountCode" defaultValue="255" className="rounded border px-2 py-2" />
        <input name="residual" type="number" step="0.01" placeholder="Hurda" className="rounded border px-2 py-2" />
      </AccForm>
      <ul className="mt-4 space-y-2">
        {rows.map((a) => (
          <li key={a.id} className="rounded-2xl border bg-white p-3 text-sm">
            {a.name} · alış {formatDate(a.purchaseDate)} {formatCurrency(a.cost)} · birikmiş {formatCurrency(a.accumulated)} · net{' '}
            {formatCurrency(a.cost - a.accumulated)}
            {!a.soldAt && (
              <AccForm url="/api/accounting/ops" body={{ action: 'asset-sell', id: a.id }} label="Sat / hurda" className="mt-2 flex gap-2 text-xs">
                <input name="saleAmount" type="number" step="0.01" placeholder="Satış tutarı" className="rounded border px-2 py-1" />
              </AccForm>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
