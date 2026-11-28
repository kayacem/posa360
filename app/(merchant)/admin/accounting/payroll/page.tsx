import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm } from '@/components/accounting/AccForm'
import { formatCurrency } from '@/lib/utils'

export default async function PayrollPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const employees = await prisma.accEmployee.findMany({
    where: { tenantId: tenant.id },
    include: { payrolls: { take: 4, orderBy: { period: 'desc' } } },
  })
  const period = new Date().toISOString().slice(0, 7)
  return (
    <div>
      <h1 className="text-2xl font-bold">Personel ve bordro</h1>
      <p className="text-sm text-slate-500">SGK işçi/işveren, damga, gelir vergisi dilimi (basit %15). Fiş: 770 / 360 / 361 / 335.</p>
      <AccForm url="/api/accounting/ops" body={{ action: 'employee' }} label="Personel">
        <input name="name" required placeholder="Ad soyad" className="rounded border px-2 py-2" />
        <input name="tckn" placeholder="TCKN" className="rounded border px-2 py-2" />
        <input name="sgkNo" placeholder="SGK no" className="rounded border px-2 py-2" />
        <input name="salary" type="number" step="0.01" placeholder="Brüt maaş" className="rounded border px-2 py-2" />
        <input name="leaveDays" type="number" defaultValue={14} placeholder="İzin gün" className="rounded border px-2 py-2" />
      </AccForm>
      <ul className="mt-4 space-y-3">
        {employees.map((e) => (
          <li key={e.id} className="rounded-2xl border bg-white p-4 text-sm">
            <strong>
              {e.name} · brüt {formatCurrency(e.salary)} · izin {e.leaveDays}g
            </strong>
            <AccForm url="/api/accounting/ops" body={{ action: 'payroll', employeeId: e.id }} label="Bordro hesapla" className="mt-2 flex gap-2">
              <input name="period" defaultValue={period} className="rounded border px-2 py-1" />
              <input name="gross" type="number" step="0.01" defaultValue={e.salary} className="rounded border px-2 py-1" />
            </AccForm>
            {e.payrolls.map((p) => (
              <p key={p.id}>
                {p.period}: net {formatCurrency(p.net)} · GV {formatCurrency(p.incomeTax)} · SGK {formatCurrency(p.sgkEmployee + p.sgkEmployer)}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </div>
  )
}
