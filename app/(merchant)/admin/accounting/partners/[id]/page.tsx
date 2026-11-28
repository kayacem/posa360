import { notFound } from 'next/navigation'
import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting, partnerBalance } from '@/lib/accounting'
import prisma from '@/lib/db'
import { formatCurrency, formatDate } from '@/lib/utils'
import { AccForm } from '@/components/accounting/AccForm'

export default async function PartnerDetail({ params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const { id } = await params
  const partner = await prisma.accPartner.findFirst({
    where: { id, tenantId: tenant.id },
    include: { invoices: { orderBy: { date: 'desc' }, take: 40 } },
  })
  if (!partner) notFound()
  const bal = await partnerBalance(tenant.id, partner.id)
  const lines = await prisma.accLine.findMany({
    where: { partnerId: id, voucher: { tenantId: tenant.id, status: 'POSTED' } },
    include: { voucher: true, account: true },
    orderBy: { voucher: { date: 'asc' } },
  })
  const now = Date.now()
  const aging = { d30: 0, d60: 0, d90: 0, d90p: 0 }
  for (const inv of partner.invoices.filter((i) => i.status === 'POSTED')) {
    const days = inv.dueDate ? Math.floor((now - inv.dueDate.getTime()) / 86400000) : 0
    const open = inv.total
    if (days <= 30) aging.d30 += open
    else if (days <= 60) aging.d60 += open
    else if (days <= 90) aging.d90 += open
    else aging.d90p += open
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{partner.title}</h1>
      <p className="text-sm text-slate-500">
        {partner.taxOffice} {partner.vkn} · vade {partner.paymentTermDays}g · risk {formatCurrency(partner.riskLimit)} · bakiye{' '}
        {formatCurrency(bal.balance)}
      </p>
      <p className="text-sm">
        Yaşlandırma 0-30 {formatCurrency(aging.d30)} · 31-60 {formatCurrency(aging.d60)} · 61-90 {formatCurrency(aging.d90)} · 90+{' '}
        {formatCurrency(aging.d90p)}
      </p>
      <AccForm url="/api/accounting/ops" body={{ action: 'receipt', partnerId: partner.id }} label="Tahsilat / ödeme">
        <select name="kind" className="rounded border px-2 py-2">
          <option value="COLLECTION">Tahsilat</option>
          <option value="PAYMENT">Ödeme</option>
        </select>
        <input name="amount" type="number" step="0.01" required placeholder="Tutar" className="rounded border px-2 py-2" />
        <input name="description" placeholder="Makbuz açıklama" className="rounded border px-2 py-2" />
      </AccForm>
      <section className="rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Cari ekstre / mutabakat mektubu</h2>
        <a href="javascript:print()" className="text-xs underline">
          Yazdır / PDF
        </a>
        <table className="mt-2 w-full">
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-b">
                <td>{formatDate(l.voucher.date)}</td>
                <td>
                  {l.voucher.type}-{l.voucher.number}
                </td>
                <td>{l.account.code}</td>
                <td>{l.debit}</td>
                <td>{l.credit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
