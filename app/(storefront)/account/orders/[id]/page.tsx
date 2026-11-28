import { auth } from '@/lib/next-auth'
import { redirect, notFound } from 'next/navigation'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { formatCurrency, formatDate } from '@/lib/utils'
import Link from 'next/link'
import { CancelOrderButton } from '@/components/storefront/CancelOrderButton'

export const dynamic = 'force-dynamic'

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.email) redirect('/login')
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const { id } = await params
  const order = await prisma.order.findFirst({
    where: { id, tenantId: tenant.id, customerEmail: session.user.email },
    include: { items: true, shipments: true, payments: true, returns: true },
  })
  if (!order) notFound()

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10">
      <Link href="/account/orders" className="text-sm underline">
        ← Siparişlerim
      </Link>
      <h1 className="mt-2 text-2xl font-bold">#{order.orderNumber}</h1>
      <p className="text-sm text-gray-500">{formatDate(order.createdAt)} · {order.status} · {order.paymentStatus}</p>
      <ul className="mt-6 space-y-2">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between border-b py-2 text-sm">
            <span>
              {item.productName} {item.variantName ? `(${item.variantName})` : ''} ×{item.quantity}
            </span>
            <span>{formatCurrency(item.total)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 font-semibold">Toplam {formatCurrency(order.total)}</p>
      {order.shipments.map((row) => (
        <p key={row.id} className="mt-2 text-sm">
          Kargo: {row.carrier} · {row.trackingNumber}
        </p>
      ))}
      {['PENDING', 'CONFIRMED'].includes(order.status) && <CancelOrderButton orderId={order.id} />}
      {order.status === 'DELIVERED' && (
        <Link href={`/account/returns/new?orderId=${order.id}`} className="mt-4 inline-block underline">
          İade talebi
        </Link>
      )}
    </div>
  )
}
