import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { SupplierForm } from '@/components/stock/SupplierForm'

export default async function SuppliersPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const suppliers = await prisma.supplier.findMany({
    where: { tenantId: tenant.id },
    include: { products: true, purchaseOrders: { take: 5, orderBy: { createdAt: 'desc' } } },
    orderBy: { name: 'asc' },
  })
  return (
    <div>
      <h1 className="text-2xl font-bold">Tedarikçiler</h1>
      <p className="text-sm text-slate-500">İletişim, vergi, vade, teslim süresi ve ürün fiyat geçmişi.</p>
      <SupplierForm />
      <ul className="mt-6 space-y-3">
        {suppliers.map((s) => (
          <li key={s.id} className="rounded-2xl border bg-white p-4 text-sm">
            <strong>{s.name}</strong>
            <p>
              {s.email} · {s.phone} · VKN {s.taxNumber || '—'} · vade {s.paymentTermDays} gün · teslim {s.leadTimeDays} gün
            </p>
            <p className="text-slate-500">{s.address}</p>
            <p>{s.products.length} ürün eşleşmesi · son sipariş {s.purchaseOrders[0]?.documentNo || '—'}</p>
            {!s.isActive && <p className="text-amber-700">Pasif</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
