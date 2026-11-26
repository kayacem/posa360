import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { updateProductPrice } from '../actions'

export default async function PricesPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const products = await prisma.product.findMany({
    where: { tenantId: tenant.id },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, price: true, compareAtPrice: true, costPrice: true },
  })
  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">← Modüller</Link>
      <h1 className="mt-2 text-2xl font-bold">Fiyatlar</h1>
      <div className="mt-6 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Ürün</th>
              <th className="px-4 py-3">Maliyet</th>
              <th className="px-4 py-3">Satış</th>
              <th className="px-4 py-3">Karşılaştırma</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-4 py-3 font-medium">{product.name}</td>
                <td className="px-4 py-3 text-slate-500">{product.costPrice ?? '—'}</td>
                <td className="px-4 py-3" colSpan={3}>
                  <form action={updateProductPrice} className="flex flex-wrap gap-2">
                    <input type="hidden" name="productId" value={product.id} />
                    <input name="price" inputMode="decimal" defaultValue={product.price} className="w-28 rounded-lg border px-2 py-1" />
                    <input name="compareAtPrice" inputMode="decimal" defaultValue={product.compareAtPrice ?? ''} placeholder="Karşılaştırma" className="w-32 rounded-lg border px-2 py-1" />
                    <button className="rounded-lg bg-[#16131f] px-3 py-1 text-xs font-semibold text-[#c8f24a]">Kaydet</button>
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
