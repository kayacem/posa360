import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm } from '@/components/accounting/AccForm'
import { formatDate } from '@/lib/utils'

export default async function AccSettingsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const [setting, mappings, audits, firms] = await Promise.all([
    prisma.accSetting.findUnique({ where: { tenantId: tenant.id } }),
    prisma.accMapping.findMany({ where: { tenantId: tenant.id } }),
    prisma.auditLog.findMany({
      where: { tenantId: tenant.id, entity: { startsWith: 'Acc' } },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
    prisma.tenant.findMany({ select: { id: true, name: true, slug: true }, take: 20 }),
  ])
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Muhasebe ayarları</h1>
      <AccForm url="/api/accounting/ops" body={{ action: 'settings' }} label="Kaydet">
        <input name="allowedIps" defaultValue={setting?.allowedIps} placeholder="IP kısıtı (virgül)" className="rounded border px-2 py-2" />
        <input name="approvalThreshold" type="number" defaultValue={setting?.approvalThreshold} placeholder="Onay eşiği" className="rounded border px-2 py-2" />
        <input name="gibIntegrator" defaultValue={setting?.gibIntegrator} placeholder="GİB entegratör" className="rounded border px-2 py-2" />
        <input name="archiveYears" type="number" defaultValue={setting?.archiveYears || 10} className="rounded border px-2 py-2" />
        <label className="flex items-center gap-2 text-xs sm:col-span-3">
          <input type="checkbox" name="requireApproval" defaultChecked={setting?.requireApproval} /> Kritik fiş onayı
        </label>
      </AccForm>
      <section className="rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Otomatik muhasebeleştirme</h2>
        {mappings.map((m) => (
          <p key={m.id}>
            {m.event}: {m.debitCode} / {m.creditCode} KDV {m.vatCode}
          </p>
        ))}
      </section>
      <section className="rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">SMMM / firma şablonu kopyala</h2>
        <AccForm url="/api/accounting/ops" body={{ action: 'copy-coa' }} label="Hesap planı kopyala" className="mt-2 flex gap-2">
          <select name="fromTenantId" className="rounded border px-2 py-1">
            {firms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.slug})
              </option>
            ))}
          </select>
        </AccForm>
        <AccForm url="/api/accounting/ops" body={{ action: 'import-vouchers' }} label="Logo/Mikro CSV fiş" className="mt-2">
          <textarea name="csv" placeholder="tarih;tip;açıklama;hesap;borç;alacak" className="min-h-[80px] w-full rounded border px-2 py-1" />
        </AccForm>
      </section>
      <section className="rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Denetim izi</h2>
        {audits.map((a) => (
          <p key={a.id}>
            {formatDate(a.createdAt)} · {a.userId} · {a.action} · {a.entity} {a.changes}
          </p>
        ))}
      </section>
    </div>
  )
}
