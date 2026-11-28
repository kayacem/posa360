import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { MobileCount } from '@/components/stock/MobileCount'

export default async function MobileStockPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [warehouses, products] = await Promise.all([
    prisma.warehouse.findMany({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.product.findMany({
      where: { tenantId: tenant.id, isActive: true },
      select: { id: true, name: true, sku: true, barcode: true, unit: true },
      take: 500,
    }),
  ])
  return (
    <div>
      <h1 className="text-2xl font-bold">Mobil sayım</h1>
      <p className="text-sm text-slate-500">Kamerayla barkod, çevrimdışı kuyruk, sonra senkron. PWA olarak ana ekrana eklenebilir.</p>
      <MobileCount warehouses={warehouses} products={products} />
    </div>
  )
}
