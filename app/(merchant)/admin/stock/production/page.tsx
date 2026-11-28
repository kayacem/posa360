import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { ProductionPanel } from '@/components/stock/ProductionPanel'

export default async function ProductionPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [products, warehouses, boms, orders] = await Promise.all([
    prisma.product.findMany({
      where: { tenantId: tenant.id },
      select: { id: true, name: true, sku: true },
      orderBy: { name: 'asc' },
    }),
    prisma.warehouse.findMany({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.bom.findMany({ where: { tenantId: tenant.id }, include: { lines: true, product: true } }),
    prisma.productionOrder.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: 'desc' }, take: 30 }),
  ])
  const bundles = await prisma.bundleItem.findMany({
    where: { productId: { in: products.map((p) => p.id) } },
  })
  const names = new Map(products.map((p) => [p.id, p.name]))
  return (
    <div>
      <h1 className="text-2xl font-bold">Üretim / reçete / set</h1>
      <p className="text-sm text-slate-500">BOM ile hammadde düşümü + mamul girişi. Set satışta bileşenler stoktan düşer.</p>
      <ProductionPanel products={products} warehouses={warehouses} />
      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border bg-white p-4 text-sm">
          <h2 className="font-semibold">Reçeteler</h2>
          {boms.map((b) => (
            <div key={b.id} className="mt-2 border-t pt-2">
              <strong>{b.product.name}</strong> fire %{Math.round(b.wasteRate * 100)}
              {b.lines.map((l) => (
                <p key={l.id}>
                  {names.get(l.componentId) || l.componentId} × {l.quantity}
                </p>
              ))}
            </div>
          ))}
        </div>
        <div className="rounded-2xl border bg-white p-4 text-sm">
          <h2 className="font-semibold">Set / paket</h2>
          {bundles.map((b) => (
            <p key={b.id}>
              {names.get(b.productId)} ← {names.get(b.componentId)} × {b.quantity}
            </p>
          ))}
          <h2 className="mt-4 font-semibold">Üretim emirleri</h2>
          {orders.map((o) => (
            <p key={o.id}>
              {o.documentNo} {names.get(o.productId)} {o.qty} · {o.status}
            </p>
          ))}
        </div>
      </section>
    </div>
  )
}
