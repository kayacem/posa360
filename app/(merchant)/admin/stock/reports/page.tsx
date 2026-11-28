import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { ReportsClient } from '@/components/stock/ReportsClient'

export default async function ReportsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const warehouses = await prisma.warehouse.findMany({ where: { tenantId: tenant.id } })
  const categories = await prisma.category.findMany({ where: { tenantId: tenant.id }, select: { id: true, name: true } })
  return (
    <div>
      <h1 className="text-2xl font-bold">Stok raporları</h1>
      <p className="text-sm text-slate-500">Değer, ABC, devir, ölü stok, fire, sayım farkı, tedarikçi, hareket föyü. CSV/PDF.</p>
      <ReportsClient warehouses={warehouses} categories={categories} />
    </div>
  )
}
