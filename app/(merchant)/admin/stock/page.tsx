import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { updateProductStock } from '../actions'

export default async function StockPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const products = await prisma.product.findMany({
    where: { tenantId: tenant.id },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, sku: true, stock: true, lowStockThreshold: true, trackInventory: true },
  })
  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">← Modüller</Link>
      <h1 className="mt-2 text-2xl font-bold">Stok</h1>
      <div className="mt-6 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Ürün</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Adet</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-4 py-3 font-medium">
                  {product.name}
                  {product.trackInventory && product.lowStockThreshold != null && product.stock <= product.lowStockThreshold && (
                    <span className="ml-2 text-xs font-semibold text-amber-700">Kritik</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-500">{product.sku || '—'}</td>
                <td className="px-4 py-3" colSpan={2}>
                  <form action={updateProductStock} className="flex gap-2">
                    <input type="hidden" name="productId" value={product.id} />
                    <input name="stock" type="number" min={0} defaultValue={product.stock} className="w-24 rounded-lg border px-2 py-1" />
                    <button className="rounded-lg bg-[#16131f] px-3 py-1 text-xs font-semibold text-[#c8f24a]">Güncelle</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <p className="px-4 py-10 text-center text-slate-500">Ürün yok.</p>}
      </div>
    </div>
  )
}
