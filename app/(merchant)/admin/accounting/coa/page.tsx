import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm } from '@/components/accounting/AccForm'

export default async function CoaPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const rows = await prisma.accAccount.findMany({ where: { tenantId: tenant.id }, orderBy: { code: 'asc' } })
  return (
    <div>
      <h1 className="text-2xl font-bold">Tekdüzen hesap planı</h1>
      <p className="text-sm text-slate-500">3 haneli TDHP hazır. Alt hesap: 120.01.001. Pasife al, silme.</p>
      <AccForm url="/api/accounting/accounts" label="Hesap aç">
        <input name="code" required placeholder="120.01.001" className="rounded border px-2 py-2" />
        <input name="name" required placeholder="Ad" className="rounded border px-2 py-2" />
        <select name="type" className="rounded border px-2 py-2">
          <option value="ASSET">Varlık</option>
          <option value="LIABILITY">Kaynak</option>
          <option value="EQUITY">Özkaynak</option>
          <option value="INCOME">Gelir</option>
          <option value="EXPENSE">Gider</option>
        </select>
      </AccForm>
      <table className="mt-4 w-full text-sm">
        <thead className="text-left text-xs uppercase text-slate-500">
          <tr>
            <th className="py-2">Kod</th>
            <th>Ad</th>
            <th>Tip</th>
            <th>Sınıf</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b">
              <td className="py-1 font-mono">{r.code}</td>
              <td>{r.name}</td>
              <td>{r.type}</td>
              <td>{r.classNo}</td>
              <td>{r.isActive ? 'aktif' : 'pasif'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
