import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { formatCurrency } from '@/lib/utils'
import { BulkImport } from '@/components/stock/BulkImport'

export default async function StockCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; dead?: string }>
}) {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const { q, dead } = await searchParams
  const products = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { sku: { contains: q, mode: 'insensitive' } }] } : {}),
    },
    include: { stockBalances: true, barcodes: true, brand: true },
    orderBy: { name: 'asc' },
    take: 200,
  })
  const rows = dead
    ? products.filter((p) => !p.lastMovementAt || Date.now() - p.lastMovementAt.getTime() > 90 * 86400000)
    : products
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Stok kartları</h1>
        <div className="flex gap-2 text-sm">
          <a className="underline" href="/api/stock/export?kind=balances">Excel/CSV</a>
          <Link href="/admin/products/import" className="underline">CSV içe aktar</Link>
          <Link href="/admin/stock/cards?dead=1" className="underline">Ölü stok</Link>
        </div>
      </div>
      <form className="mt-4">
        <input name="q" defaultValue={q} placeholder="SKU, barkod, ad" className="rounded-lg border px-3 py-2 text-sm" />
      </form>
      <BulkImport />
      <div className="mt-4 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">SKU</th>
              <th className="px-3 py-2">Ad</th>
              <th className="px-3 py-2">Birim</th>
              <th className="px-3 py-2">Barkod</th>
              <th className="px-3 py-2">Eldeki</th>
              <th className="px-3 py-2">Rezerve</th>
              <th className="px-3 py-2">Kullanılabilir</th>
              <th className="px-3 py-2">Min/ROP</th>
              <th className="px-3 py-2">Satış</th>
              <th className="px-3 py-2">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((p) => {
              const on = p.stockBalances.reduce((s, b) => s + b.onHand, 0)
              const res = p.stockBalances.reduce((s, b) => s + b.reserved, 0)
              return (
                <tr key={p.id}>
                  <td className="px-3 py-2 font-mono">{p.sku || '—'}</td>
                  <td className="px-3 py-2">
                    <Link href={`/admin/stock/cards/${p.id}`} className="font-medium underline">
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{p.unit} {p.unitFactor !== 1 ? `(1 ${p.purchaseUnit}=${p.unitFactor} ${p.unit})` : ''}</td>
                  <td className="px-3 py-2">{p.barcodes[0]?.code || p.barcode || '—'}</td>
                  <td className="px-3 py-2">{on}</td>
                  <td className="px-3 py-2">{res}</td>
                  <td className="px-3 py-2 font-semibold">{on - res}</td>
                  <td className="px-3 py-2">{p.minStock}/{p.reorderPoint}</td>
                  <td className="px-3 py-2">{formatCurrency(p.price)}</td>
                  <td className="px-3 py-2">{p.isActive ? 'Aktif' : 'Pasif'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
