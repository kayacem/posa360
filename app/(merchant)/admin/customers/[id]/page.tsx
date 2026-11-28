import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { notFound } from 'next/navigation'
import { formatCurrency, formatDate } from '@/lib/utils'
import Link from 'next/link'

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const { id } = await params
  const customer = await prisma.customer.findFirst({
    where: { id, tenantId: tenant.id },
    include: {
      orders: { orderBy: { createdAt: 'desc' }, take: 50 },
      addresses: true,
    },
  })
  if (!customer) notFound()
  return (
    <div>
      <Link href="/admin/customers" className="text-sm underline">
        ← Müşteriler
      </Link>
      <h1 className="mt-2 text-2xl font-bold">
        {customer.firstName} {customer.lastName}
      </h1>
      <p className="text-sm text-slate-500">
        {customer.email} · {customer.phone}
      </p>
      <h2 className="mt-6 font-semibold">Sipariş geçmişi</h2>
      <ul className="mt-2 divide-y rounded-2xl border bg-white">
        {customer.orders.map((order) => (
          <li key={order.id} className="flex justify-between px-4 py-3 text-sm">
            <Link href={`/admin/orders/${order.id}`} className="underline">
              {order.orderNumber}
            </Link>
            <span>
              {formatDate(order.createdAt)} · {order.status} · {formatCurrency(order.total)}
            </span>
          </li>
        ))}
      </ul>
      <h2 className="mt-6 font-semibold">Adresler</h2>
      <ul className="mt-2 space-y-2 text-sm">
        {customer.addresses.map((addr) => (
          <li key={addr.id} className="rounded-xl border bg-white p-3">
            {addr.title}: {addr.addressLine1}, {addr.ilce}/{addr.il}
          </li>
        ))}
      </ul>
    </div>
  )
}
