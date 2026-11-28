import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { formatCurrency, formatDate } from '@/lib/utils'
import { InvoiceForm } from '@/components/accounting/InvoiceForm'
import { AccButton } from '@/components/accounting/AccForm'

export default async function InvoicesPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const [partners, products, invoices] = await Promise.all([
    prisma.accPartner.findMany({ where: { tenantId: tenant.id } }),
    prisma.product.findMany({ where: { tenantId: tenant.id }, select: { id: true, name: true, price: true, vatRate: true } }),
    prisma.accInvoice.findMany({
      where: { tenantId: tenant.id },
      include: { partner: true, lines: true, allocations: true },
      orderBy: { date: 'desc' },
      take: 80,
    }),
  ])
  return (
    <div>
      <h1 className="text-2xl font-bold">Fatura ve e-belge</h1>
      <p className="text-sm text-slate-500">
        Satış/alış, KDV, tevkifat, UBL-TR, e-arşiv/e-fatura kuyruğu. Fiş otomatik. İade türü IADE.
      </p>
      <AccButton url="/api/accounting/invoices" body={{ action: 'incoming' }} label="Gelen e-fatura çek" />
      <InvoiceForm
        partners={partners.map((p) => ({ id: p.id, title: p.title }))}
        products={products}
      />
      <ul className="mt-6 space-y-3">
        {invoices.map((i) => (
          <li key={i.id} className="rounded-2xl border bg-white p-4 text-sm">
            <div className="flex justify-between">
              <strong>
                {i.kind} {i.number} · {i.partner.title} · {i.eDocType} {i.gibStatus}
              </strong>
              <span>
                {formatCurrency(i.total)} · {formatDate(i.date)}
              </span>
            </div>
            <p>
              KDV {formatCurrency(i.vatAmount)} · tevkifat {formatCurrency(i.withholding)} · kapama{' '}
              {formatCurrency(i.allocations.reduce((s, a) => s + a.amount, 0))}
            </p>
            {i.ettn && <p className="font-mono text-xs">ETTN {i.ettn}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
