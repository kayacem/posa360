import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { TransferForm } from '@/components/stock/TransferForm'
import { TransferAction } from '@/components/stock/TransferAction'
import { formatDate } from '@/lib/utils'

export default async function TransfersPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [warehouses, products, transfers] = await Promise.all([
    prisma.warehouse.findMany({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.product.findMany({ where: { tenantId: tenant.id }, select: { id: true, name: true, sku: true, unit: true } }),
    prisma.stockTransfer.findMany({
      where: { tenantId: tenant.id },
      include: { fromWarehouse: true, toWarehouse: true, lines: true },
      orderBy: { createdAt: 'desc' },
      take: 80,
    }),
  ])
  return (
    <div>
      <h1 className="text-2xl font-bold">Depolar arası transfer</h1>
      <p className="text-sm text-slate-500">Çıkış → yolda (hedef depoda inbound) → giriş. Yoldaki stok ayrı görünür.</p>
      <TransferForm warehouses={warehouses} products={products} />
      <ul className="mt-6 space-y-3">
        {transfers.map((t) => (
          <li key={t.id} className="rounded-2xl border bg-white p-4 text-sm">
            <div className="flex justify-between">
              <strong>
                {t.fromWarehouse.name} → {t.toWarehouse.name}
              </strong>
              <span>
                {t.status} · {formatDate(t.createdAt)}
              </span>
            </div>
            {t.lines.map((l) => {
              const p = products.find((x) => x.id === l.productId)
              return (
                <p key={l.id}>
                  {p?.name || l.productId}: {l.quantity}
                </p>
              )
            })}
            {t.note && <p className="text-slate-500">{t.note}</p>}
            {t.status === 'IN_TRANSIT' && <TransferAction id={t.id} action="receive" label="Giriş yap (yoldan al)" />}
            {t.status === 'DRAFT' && <TransferAction id={t.id} action="ship" label="Çıkış / yola çıkar" />}
          </li>
        ))}
      </ul>
    </div>
  )
}
