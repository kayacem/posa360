import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { formatCurrency, formatDate } from '@/lib/utils'

const LABEL: Record<string, string> = {
  PENDING: 'Bekliyor',
  PAID: 'Ödendi',
  FAILED: 'Başarısız',
  REFUNDED: 'İade',
  PARTIAL_REFUND: 'Kısmi iade',
}

export default async function PaymentsPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const orders = await prisma.order.findMany({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: 'desc' },
    take: 80,
    select: { id: true, orderNumber: true, total: true, paymentStatus: true, createdAt: true },
  })
  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">← Modüller</Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Ödemeler</h1>
        <Link href="/admin/settings/payment" className="text-sm font-semibold text-[#5540d7]">Ödeme bağlantıları</Link>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Sipariş</th>
              <th className="px-4 py-3">Tutar</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3">Tarih</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-3 font-medium">
                  <Link href={`/admin/orders/${order.id}`} className="underline">{order.orderNumber}</Link>
                </td>
                <td className="px-4 py-3">{formatCurrency(order.total)}</td>
                <td className="px-4 py-3">{LABEL[order.paymentStatus] || order.paymentStatus}</td>
                <td className="px-4 py-3 text-slate-500">{formatDate(order.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="px-4 py-10 text-center text-slate-500">Ödeme kaydı yok.</p>}
      </div>
    </div>
  )
}
