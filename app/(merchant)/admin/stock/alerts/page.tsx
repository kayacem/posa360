import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { AlertActions } from '@/components/stock/AlertActions'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'

export default async function AlertsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const alerts = await prisma.stockAlert.findMany({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  const products = await prisma.product.findMany({
    where: { id: { in: [...new Set(alerts.map((a) => a.productId))] } },
    select: { id: true, name: true },
  })
  const names = new Map(products.map((p) => [p.id, p.name]))
  return (
    <div>
      <h1 className="text-2xl font-bold">Stok uyarıları</h1>
      <p className="text-sm text-slate-500">Kritik, bitti, fazla, ölü stok. Kanallar: uygulama, e-posta, SMS, Telegram/WhatsApp (ayarlar).</p>
      <AlertActions />
      <ul className="mt-4 divide-y rounded-2xl border bg-white">
        {alerts.map((a) => (
          <li key={a.id} className={`flex justify-between px-4 py-3 text-sm ${a.isRead ? 'opacity-50' : ''}`}>
            <div>
              <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 text-xs">{a.kind}</span>
              <Link href={`/admin/stock/cards/${a.productId}`} className="underline">
                {names.get(a.productId)}
              </Link>{' '}
              {a.message}
            </div>
            <span>{formatDate(a.createdAt)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
