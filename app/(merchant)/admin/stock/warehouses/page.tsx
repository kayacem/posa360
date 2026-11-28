import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { WarehouseForm } from '@/components/stock/WarehouseForm'

export default async function WarehousesPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const warehouses = await prisma.warehouse.findMany({
    where: { tenantId: tenant.id },
    include: { locations: true, balances: { select: { onHand: true, inbound: true } } },
    orderBy: { createdAt: 'asc' },
  })
  return (
    <div>
      <h1 className="text-2xl font-bold">Depolar</h1>
      <p className="mt-1 text-sm text-slate-500">Ana depo, mağaza, şube, araç, fason. Raf/koridor/göz ve depolar arası yoldaki stok.</p>
      <WarehouseForm />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {warehouses.map((w) => (
          <article key={w.id} className="rounded-2xl border bg-white p-4">
            <h2 className="font-semibold">
              {w.name} <span className="text-xs text-slate-400">{w.code} · {w.kind}</span>
            </h2>
            <p className="text-sm text-slate-500">{w.address || 'Adres yok'}</p>
            <p className="mt-2 text-sm">
              Eldeki {w.balances.reduce((s, b) => s + b.onHand, 0)} · yolda {w.balances.reduce((s, b) => s + b.inbound, 0)}
              {w.allowNegative ? ' · negatif izinli' : ''}
            </p>
            <ul className="mt-2 text-xs text-slate-600">
              {w.locations.map((l) => (
                <li key={l.id}>
                  {l.code} koridor {l.aisle} raf {l.shelf} göz {l.bin}
                </li>
              ))}
            </ul>
            <WarehouseForm warehouseId={w.id} asLocation />
          </article>
        ))}
      </div>
    </div>
  )
}
