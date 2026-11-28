import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { MoveForm } from '@/components/stock/MoveForm'
import { ReverseButton } from '@/components/stock/ReverseButton'
import { formatDate } from '@/lib/utils'

export default async function MovementsPage({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string; warehouseId?: string; kind?: string }>
}) {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const sp = await searchParams
  const [products, warehouses, moves] = await Promise.all([
    prisma.product.findMany({ where: { tenantId: tenant.id }, select: { id: true, name: true, sku: true, unit: true }, orderBy: { name: 'asc' } }),
    prisma.warehouse.findMany({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.stockMovement.findMany({
      where: {
        tenantId: tenant.id,
        ...(sp.productId ? { productId: sp.productId } : {}),
        ...(sp.warehouseId ? { warehouseId: sp.warehouseId } : {}),
        ...(sp.kind ? { kind: sp.kind } : {}),
      },
      include: { product: true, warehouse: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
  ])
  return (
    <div>
      <h1 className="text-2xl font-bold">Stok hareketleri</h1>
      <p className="text-sm text-slate-500">Stok doğrudan değiştirilmez. Düzeltme için ters kayıt alınır; satır silinmez.</p>
      <div className="mt-4">
        <MoveForm products={products} warehouses={warehouses} />
      </div>
      <form className="mt-4 flex gap-2 text-sm">
        <select name="kind" className="rounded border px-2 py-1" defaultValue={sp.kind || ''}>
          <option value="">Tüm tipler</option>
          {['PURCHASE', 'SALE', 'WASTE', 'TRANSFER_OUT', 'TRANSFER_IN', 'RESERVE', 'SHIP', 'COUNT_PLUS', 'COUNT_MINUS'].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <button className="rounded border px-2">Filtrele</button>
        <a className="underline" href="/api/stock/export?kind=moves">CSV</a>
      </form>
      <table className="mt-4 w-full text-sm">
        <thead className="text-left text-xs uppercase text-slate-500">
          <tr>
            <th className="py-2">Tarih</th>
            <th>Tip</th>
            <th>Ürün</th>
            <th>Depo</th>
            <th>Miktar</th>
            <th>Belge</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {moves.map((m) => (
            <tr key={m.id} className="border-b">
              <td className="py-1">{formatDate(m.createdAt)}</td>
              <td>{m.kind}</td>
              <td>{m.product.name}</td>
              <td>{m.warehouse?.name}</td>
              <td>{m.quantity}</td>
              <td>{m.documentNo}</td>
              <td>{m.reversedOfId ? 'ters' : <ReverseButton id={m.id} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
