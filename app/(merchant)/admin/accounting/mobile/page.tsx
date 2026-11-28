import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting, trialBalance } from '@/lib/accounting'
import prisma from '@/lib/db'
import { formatCurrency } from '@/lib/utils'
import { AccButton } from '@/components/accounting/AccForm'

export default async function AccMobilePage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const tb = await trialBalance(tenant.id)
  const pick = (c: string) => tb.find((r) => r.code === c)?.balance || 0
  const pending = await prisma.accInvoice.findMany({
    where: { tenantId: tenant.id, status: 'DRAFT' },
    include: { partner: true },
    take: 10,
  })
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Mobil özet</h1>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs">Kasa</p>
          <p className="text-xl font-bold">{formatCurrency(pick('100'))}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs">Banka</p>
          <p className="text-xl font-bold">{formatCurrency(pick('102'))}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs">Alacak</p>
          <p className="text-xl font-bold">{formatCurrency(pick('120'))}</p>
        </div>
        <div className="rounded-2xl border bg-white p-4">
          <p className="text-xs">Borç</p>
          <p className="text-xl font-bold">{formatCurrency(-pick('320'))}</p>
        </div>
      </div>
      <h2 className="font-semibold">Fatura onayı bekleyen</h2>
      {pending.map((p) => (
        <div key={p.id} className="rounded-xl border bg-white p-3 text-sm">
          {p.partner.title} {formatCurrency(p.total)}
        </div>
      ))}
      <AccButton url="/api/accounting/ops" body={{ action: 'fx-pull' }} label="Kurları güncelle" />
    </div>
  )
}
