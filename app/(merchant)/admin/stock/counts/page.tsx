import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { CountForm } from '@/components/stock/CountForm'
import { CountPostButton } from '@/components/stock/CountPostButton'
import { formatDate } from '@/lib/utils'

export default async function CountsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [warehouses, products, counts, setting] = await Promise.all([
    prisma.warehouse.findMany({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.product.findMany({
      where: { tenantId: tenant.id },
      select: { id: true, name: true, sku: true, barcode: true, unit: true },
    }),
    prisma.inventoryCount.findMany({
      where: { tenantId: tenant.id },
      include: { warehouse: true, lines: true },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
    prisma.stockSetting.findUnique({ where: { tenantId: tenant.id } }),
  ])
  const names = new Map(products.map((p) => [p.id, p.name]))
  return (
    <div>
      <h1 className="text-2xl font-bold">Sayım</h1>
      <p className="text-sm text-slate-500">
        Genel veya döngüsel sayım. Farklar onayla COUNT_PLUS / COUNT_MINUS hareketi olur.{' '}
        {setting?.countingFrozen ? 'Hareketler donduruldu.' : ''}
      </p>
      <CountForm warehouses={warehouses} products={products} frozen={Boolean(setting?.countingFrozen)} />
      <ul className="mt-6 space-y-3">
        {counts.map((c) => (
          <li key={c.id} className="rounded-2xl border bg-white p-4 text-sm">
            <strong>
              {c.note || 'Sayım'} · {c.warehouse.name} · {c.status} · {formatDate(c.createdAt)}
            </strong>
            {c.lines.map((l) => (
              <p key={l.id}>
                {names.get(l.productId) || l.productId}: sistem {l.expected} · sayılan {l.counted ?? '—'} · fark{' '}
                {l.counted == null ? '—' : l.counted - l.expected}
              </p>
            ))}
            {c.status !== 'POSTED' && <CountPostButton id={c.id} />}
          </li>
        ))}
      </ul>
    </div>
  )
}
