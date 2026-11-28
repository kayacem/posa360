import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { formatCurrency } from '@/lib/utils'

export default async function StockDashboard() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const since = new Date(Date.now() - 86400000)
  const [balances, critical, alerts, pendingPo, todayMoves, inbound] = await Promise.all([
    prisma.stockBalance.findMany({
      where: { tenantId: tenant.id },
      include: { product: true, warehouse: true },
    }),
    prisma.product.count({
      where: { tenantId: tenant.id, isActive: true, stock: { lte: 3 } },
    }),
    prisma.stockAlert.count({ where: { tenantId: tenant.id, isRead: false } }),
    prisma.purchaseOrder.count({ where: { tenantId: tenant.id, status: { in: ['DRAFT', 'APPROVED', 'SENT', 'PARTIAL'] } } }),
    prisma.stockMovement.count({ where: { tenantId: tenant.id, createdAt: { gte: since } } }),
    prisma.stockBalance.aggregate({ where: { tenantId: tenant.id }, _sum: { inbound: true, reserved: true, onHand: true } }),
  ])
  const value = balances.reduce((s, b) => s + b.onHand * b.avgCost, 0)
  const dead = balances.filter((b) => !b.product.lastMovementAt || Date.now() - b.product.lastMovementAt.getTime() > 90 * 86400000).length

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Stok özeti</h1>
        <Link href="/admin/stock/mobile" className="text-sm underline">
          Telefonla sayım
        </Link>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Kritik stok', String(critical)],
          ['Okunmamış uyarı', String(alerts)],
          ['Bekleyen satın alma', String(pendingPo)],
          ['Bugünkü hareket', String(todayMoves)],
          ['Eldeki', String(inbound._sum.onHand || 0)],
          ['Rezerve', String(inbound._sum.reserved || 0)],
          ['Yolda', String(inbound._sum.inbound || 0)],
          ['Stok değeri', formatCurrency(value)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-4">
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-500">{dead} ürün 90 gündür hareketsiz (ölü stok).</p>
      <div className="mt-6 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Ürün</th>
              <th className="px-4 py-3">Depo</th>
              <th className="px-4 py-3">Eldeki</th>
              <th className="px-4 py-3">Rezerve</th>
              <th className="px-4 py-3">Yolda</th>
              <th className="px-4 py-3">Kullanılabilir</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {balances.slice(0, 30).map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-2">
                  <Link href={`/admin/stock/cards/${row.productId}`} className="font-medium underline">
                    {row.product.name}
                  </Link>
                </td>
                <td className="px-4 py-2">{row.warehouse.name}</td>
                <td className="px-4 py-2">{row.onHand}</td>
                <td className="px-4 py-2">{row.reserved}</td>
                <td className="px-4 py-2">{row.inbound}</td>
                <td className="px-4 py-2 font-semibold">{row.onHand - row.reserved}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
