import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm, AccButton } from '@/components/accounting/AccForm'
import { formatDate } from '@/lib/utils'

export default async function InboxPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const rows = await prisma.accInbox.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: 'desc' } })
  return (
    <div>
      <h1 className="text-2xl font-bold">Müşteri belge paylaşımı</h1>
      <p className="text-sm text-slate-500">Müşteri yükler, müşavir işler. Firma verisi izole (tenant).</p>
      <AccForm url="/api/accounting/ops" body={{ action: 'inbox' }} label="Belge bırak">
        <input name="title" required placeholder="Konu" className="rounded border px-2 py-2" />
        <input name="fileUrl" placeholder="Dosya URL" className="rounded border px-2 py-2" />
        <select name="fromRole" className="rounded border px-2 py-2">
          <option value="CUSTOMER">Müşteri</option>
          <option value="ADVISOR">Müşavir</option>
        </select>
        <textarea name="body" placeholder="Not" className="rounded border px-2 py-2 sm:col-span-3" />
      </AccForm>
      <ul className="mt-4 space-y-2 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="flex justify-between rounded-2xl border bg-white p-3">
            <span>
              {r.title} · {r.fromRole} · {r.status} · {formatDate(r.createdAt)}
            </span>
            <AccButton url="/api/accounting/ops" body={{ action: 'inbox-status', id: r.id, status: 'DONE' }} label="İşlendi" />
          </li>
        ))}
      </ul>
    </div>
  )
}
