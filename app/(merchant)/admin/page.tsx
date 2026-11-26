import Link from 'next/link'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { formatCurrency } from '@/lib/utils'
import { ActivityTable, type ActivityRow } from '@/components/merchant/ActivityTable'

const STATUS_LABEL: Record<string, { label: string; tone: ActivityRow['tone'] }> = {
  DELIVERED: { label: 'Teslim', tone: 'green' },
  SHIPPED: { label: 'Kargoda', tone: 'amber' },
  PREPARING: { label: 'Hazırlanıyor', tone: 'amber' },
  CONFIRMED: { label: 'Onaylandı', tone: 'amber' },
  PENDING: { label: 'Bekliyor', tone: 'amber' },
  CANCELLED: { label: 'İptal', tone: 'red' },
  REFUNDED: { label: 'İade', tone: 'gray' },
}

function monthStart(offset: number) {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() + offset, 1)
}

function changeLabel(current: number, previous: number) {
  if (previous <= 0) return 'bu ay'
  const pct = Math.round(((current - previous) / previous) * 100)
  return `${pct > 0 ? '+' : ''}${pct}% geçen aya göre`
}

export default async function MerchantDashboard() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const session = await auth()
  const firstName = (session?.user?.name || 'yönetici').split(' ')[0]
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar'

  const thisMonth = monthStart(0)
  const lastMonth = monthStart(-1)
  const [orders, payments, expenses, shippingCount, preparingCount] = await Promise.all([
    prisma.order.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        total: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
      },
    }),
    prisma.payment.findMany({
      where: { order: { tenantId: tenant.id }, status: { in: ['PAID', 'PARTIAL_REFUND'] } },
      select: { method: true, amount: true },
    }),
    prisma.merchantRecord.aggregate({
      where: { tenantId: tenant.id, kind: 'EXPENSE' },
      _sum: { amount: true },
    }),
    prisma.order.count({ where: { tenantId: tenant.id, status: 'SHIPPED' } }),
    prisma.order.count({ where: { tenantId: tenant.id, status: { in: ['PREPARING', 'CONFIRMED', 'PENDING'] } } }),
  ])

  const paid = (order: { paymentStatus: string; status: string }) =>
    order.paymentStatus === 'PAID' || order.paymentStatus === 'PARTIAL_REFUND'
  const inMonth = (date: Date, start: Date) => date >= start && date < new Date(start.getFullYear(), start.getMonth() + 1, 1)

  const collected = orders.filter(paid).reduce((sum, order) => sum + order.total, 0)
  const thisPaid = orders.filter((order) => paid(order) && inMonth(order.createdAt, thisMonth)).reduce((sum, order) => sum + order.total, 0)
  const lastPaid = orders.filter((order) => paid(order) && inMonth(order.createdAt, lastMonth)).reduce((sum, order) => sum + order.total, 0)
  const refunded = orders.filter((order) => order.paymentStatus === 'REFUNDED').reduce((sum, order) => sum + order.total, 0)
  const expenseTotal = expenses._sum.amount || 0
  const monthOrders = orders.filter((order) => inMonth(order.createdAt, thisMonth))
  const progress = monthOrders.length === 0 ? 0 : Math.round((monthOrders.filter((order) => order.status === 'DELIVERED').length / monthOrders.length) * 100)

  const methodMap = new Map<string, { count: number; amount: number }>()
  for (const payment of payments) {
    const key = payment.method === 'havale' ? 'Havale' : payment.method === 'card' ? 'Kart' : payment.method
    const row = methodMap.get(key) || { count: 0, amount: 0 }
    row.count += 1
    row.amount += payment.amount
    methodMap.set(key, row)
  }
  const wallets = Array.from(methodMap.entries()).slice(0, 3)

  const months = Array.from({ length: 6 }, (_, index) => {
    const start = monthStart(index - 5)
    const label = start.toLocaleDateString('tr-TR', { month: 'short' }).replace('.', '')
    const slice = orders.filter((order) => inMonth(order.createdAt, start))
    return {
      label,
      income: slice.filter(paid).reduce((sum, order) => sum + order.total, 0),
      returns: slice.filter((order) => order.status === 'REFUNDED' || order.status === 'CANCELLED').reduce((sum, order) => sum + order.total, 0),
    }
  })
  const maxBar = Math.max(1, ...months.flatMap((month) => [month.income, month.returns]))

  const rows: ActivityRow[] = orders.slice(0, 8).map((order) => {
    const meta = STATUS_LABEL[order.status] || { label: order.status, tone: 'gray' as const }
    return {
      id: order.id,
      number: order.orderNumber,
      title: order.customerName,
      amount: formatCurrency(order.total),
      status: meta.label,
      tone: meta.tone,
      date: order.createdAt.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    }
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{hello}, {firstName}</h1>
        <p className="mt-1 text-sm text-neutral-500">Siparişler, tahsilat ve iadeler bu ekranda.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="rounded-[28px] border border-black/5 bg-white p-5 shadow-sm lg:col-span-4">
          <p className="text-sm text-neutral-500">Tahsil edilen</p>
          <p className="mt-2 text-4xl font-semibold tracking-tight">{formatCurrency(collected)}</p>
          <p className="mt-2 text-sm text-emerald-600">{changeLabel(thisPaid, lastPaid)}</p>
          <div className="mt-5 flex gap-2">
            <Link href="/admin/orders" className="rounded-full bg-neutral-950 px-4 py-2 text-sm font-medium text-white">Siparişler</Link>
            <Link href="/admin/payments" className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium">Ödemeler</Link>
          </div>
          <div className="mt-6">
            <p className="text-xs text-neutral-400">Tahsilat kanalları · {wallets.reduce((sum, [, row]) => sum + row.count, 0)} ödeme</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {wallets.map(([name, row]) => (
                <div key={name} className="rounded-2xl bg-neutral-50 p-3">
                  <p className="text-xs text-neutral-500">{name}</p>
                  <p className="mt-1 text-sm font-semibold">{formatCurrency(row.amount)}</p>
                  <p className="text-[11px] text-emerald-600">{row.count} işlem</p>
                </div>
              ))}
              {wallets.length === 0 && <p className="col-span-3 text-sm text-neutral-400">Henüz tahsilat yok.</p>}
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:col-span-4">
          <article className="rounded-[28px] bg-[#ff5a1f] p-5 text-white shadow-sm">
            <p className="text-sm text-white/80">Bu ay ciro</p>
            <p className="mt-3 text-3xl font-semibold">{formatCurrency(thisPaid)}</p>
            <p className="mt-2 text-sm text-white/80">{changeLabel(thisPaid, lastPaid)}</p>
          </article>
          <article className="rounded-[28px] border border-black/5 bg-white p-5 shadow-sm">
            <p className="text-sm text-neutral-500">İadeler</p>
            <p className="mt-3 text-3xl font-semibold">{formatCurrency(refunded)}</p>
            <p className="mt-2 text-sm text-neutral-400">Geri ödenen siparişler</p>
          </article>
          <article className="rounded-[28px] border border-black/5 bg-white p-5 shadow-sm">
            <p className="text-sm text-neutral-500">Gider</p>
            <p className="mt-3 text-3xl font-semibold">{formatCurrency(expenseTotal)}</p>
            <Link href="/admin/m/EXPENSE" className="mt-2 inline-block text-sm text-neutral-400 hover:text-neutral-700">Giderlere git</Link>
          </article>
          <article className="rounded-[28px] border border-black/5 bg-white p-5 shadow-sm">
            <p className="text-sm text-neutral-500">Geçen ay</p>
            <p className="mt-3 text-3xl font-semibold">{formatCurrency(lastPaid)}</p>
            <p className="mt-2 text-sm text-emerald-600">Tahsil edilen</p>
          </article>
        </section>

        <section className="rounded-[28px] border border-black/5 bg-white p-5 shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Gelir</h2>
            <div className="flex gap-3 text-xs text-neutral-500">
              <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-neutral-900" /> Tahsilat</span>
              <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-[#ff5a1f]" /> İade / iptal</span>
            </div>
          </div>
          <div className="mt-6 flex h-44 items-end gap-3">
            {months.map((month) => (
              <div key={month.label} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-36 items-end gap-1">
                  <div className="w-3 rounded-t bg-neutral-900" style={{ height: `${Math.max(6, (month.income / maxBar) * 144)}px` }} />
                  <div
                    className="w-3 rounded-t bg-[#ff5a1f]"
                    style={{
                      height: `${Math.max(month.returns > 0 ? 6 : 2, (month.returns / maxBar) * 144)}px`,
                      backgroundImage: 'repeating-linear-gradient(-45deg, #ff5a1f, #ff5a1f 3px, #ffd0c2 3px, #ffd0c2 6px)',
                    }}
                  />
                </div>
                <span className="text-[11px] text-neutral-400">{month.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <section className="rounded-[28px] border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Bu ay teslimat</h2>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-neutral-100">
              <div className="h-full rounded-full bg-[#ff5a1f]" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-3 flex justify-between text-sm text-neutral-500">
              <span>{monthOrders.filter((order) => order.status === 'DELIVERED').length} teslim</span>
              <span>{monthOrders.length} sipariş</span>
            </div>
          </section>
          <section className="grid grid-cols-2 gap-3">
            <Link href="/admin/orders" className="rounded-[28px] bg-neutral-950 p-5 text-white">
              <p className="text-sm text-white/70">Kargoda</p>
              <p className="mt-6 text-3xl font-semibold">{shippingCount}</p>
            </Link>
            <Link href="/admin/orders" className="rounded-[28px] bg-[#ff5a1f] p-5 text-white">
              <p className="text-sm text-white/80">Hazırlık</p>
              <p className="mt-6 text-3xl font-semibold">{preparingCount}</p>
            </Link>
          </section>
        </div>
        <div className="lg:col-span-8">
          <ActivityTable rows={rows} />
        </div>
      </div>
    </div>
  )
}
