import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { PurchaseForm } from '@/components/stock/PurchaseForm'
import { PurchaseActions } from '@/components/stock/PurchaseActions'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'

export default async function PurchasesPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [suppliers, warehouses, products, orders] = await Promise.all([
    prisma.supplier.findMany({ where: { tenantId: tenant.id } }),
    prisma.warehouse.findMany({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.product.findMany({
      where: { tenantId: tenant.id },
      select: { id: true, name: true, sku: true, costPrice: true, unit: true },
    }),
    prisma.purchaseOrder.findMany({
      where: { tenantId: tenant.id },
      include: { supplier: true, lines: true },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
  ])
  const wh = new Map(warehouses.map((w) => [w.id, w.name]))
  const names = new Map(products.map((p) => [p.id, p.name]))
  return (
    <div>
      <h1 className="text-2xl font-bold">Satın alma</h1>
      <p className="text-sm text-slate-500">
        Taslak → onay → sipariş verildi → kısmi teslim → tamamlandı. Mal kabulde eksik/fazla/hasarlı, nakliye ve kur maliyete dağılır.
      </p>
      <Link href="/admin/stock/suppliers" className="mt-2 inline-block text-sm underline">
        Tedarikçiler
      </Link>
      <PurchaseForm suppliers={suppliers} warehouses={warehouses} products={products} />
      <ul className="mt-6 space-y-3">
        {orders.map((o) => (
          <li key={o.id} className="rounded-2xl border bg-white p-4 text-sm">
            <div className="flex justify-between">
              <strong>
                {o.documentNo} · {o.supplier.name} → {wh.get(o.warehouseId || '') || 'depo yok'}
              </strong>
              <span>
                {o.status} · {formatDate(o.createdAt)}
              </span>
            </div>
            {o.lines.map((l) => (
              <p key={l.id}>
                {names.get(l.productId)}: sipariş {l.quantity} · gelen {l.receivedQty} · birim {l.unitCost}
              </p>
            ))}
            <PurchaseActions
              id={o.id}
              status={o.status}
              lines={o.lines.map((l) => ({
                id: l.id,
                name: names.get(l.productId) || l.productId,
                remaining: Math.max(0, l.quantity - l.receivedQty),
              }))}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
