import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { formatCurrency } from '@/lib/utils'

export default async function ReportsPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const since = new Date(Date.now() - 30 * 86400000)
  const [orders, expenses, paid] = await Promise.all([
    prisma.order.findMany({
      where: { tenantId: tenant.id, createdAt: { gte: since } },
      select: { total: true, status: true },
    }),
    prisma.merchantRecord.aggregate({
      where: { tenantId: tenant.id, kind: 'EXPENSE', createdAt: { gte: since } },
      _sum: { amount: true },
    }),
    prisma.order.aggregate({
      where: { tenantId: tenant.id, paymentStatus: 'PAID', createdAt: { gte: since } },
      _sum: { total: true },
      _count: true,
    }),
  ])
  const revenue = orders.reduce((sum, order) => sum + order.total, 0)
  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">← Modüller</Link>
      <h1 className="mt-2 text-2xl font-bold">Raporlar</h1>
      <p className="mt-1 text-sm text-slate-500">Son 30 gün</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Sipariş', String(orders.length)],
          ['Ciro', formatCurrency(revenue)],
          ['Tahsil edilen', formatCurrency(paid._sum.total || 0)],
          ['Gider', formatCurrency(expenses._sum.amount || 0)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
