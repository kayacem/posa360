import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { formatCurrency } from '@/lib/utils'

export default async function ReportsPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const since = new Date(Date.now() - 30 * 86400000)
  const [orders, expenses, paid, bestsellers, lowStock] = await Promise.all([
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
    prisma.orderItem.groupBy({
      by: ['productName'],
      where: { order: { tenantId: tenant.id, createdAt: { gte: since } } },
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 8,
    }),
    prisma.product.findMany({
      where: {
        tenantId: tenant.id,
        isActive: true,
        trackInventory: true,
        OR: [{ lowStockThreshold: { not: null }, stock: { lte: 5 } }, { stock: { lte: 3 } }],
      },
      orderBy: { stock: 'asc' },
      take: 12,
      select: { name: true, stock: true, sku: true },
    }),
  ])
  const revenue = orders.reduce((sum, order) => sum + order.total, 0)
  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">
        ← Modüller
      </Link>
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
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-white p-4">
          <h2 className="font-semibold">En çok satanlar</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {bestsellers.map((row) => (
              <li key={row.productName} className="flex justify-between">
                <span>{row.productName}</span>
                <span>
                  {row._sum.quantity} adet · {formatCurrency(row._sum.total || 0)}
                </span>
              </li>
            ))}
            {bestsellers.length === 0 && <li className="text-slate-500">Veri yok</li>}
          </ul>
        </section>
        <section className="rounded-2xl border bg-white p-4">
          <h2 className="font-semibold">Stok uyarıları</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {lowStock.map((row) => (
              <li key={row.sku || row.name} className="flex justify-between">
                <span>
                  {row.name} {row.sku ? `(${row.sku})` : ''}
                </span>
                <span className="font-semibold text-red-700">{row.stock}</span>
              </li>
            ))}
            {lowStock.length === 0 && <li className="text-slate-500">Kritik stok yok</li>}
          </ul>
        </section>
      </div>
    </div>
  )
}
