import { notFound } from 'next/navigation'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { formatCurrency, formatDate } from '@/lib/utils'
import { CardEditor } from '@/components/stock/CardEditor'
import { BarcodePanel } from '@/components/stock/BarcodePanel'
import Link from 'next/link'

export default async function StockCardDetail({ params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const { id } = await params
  const product = await prisma.product.findFirst({
    where: { id, tenantId: tenant.id },
    include: {
      stockBalances: { include: { warehouse: true } },
      barcodes: true,
      variants: true,
      stockMovements: { orderBy: { createdAt: 'desc' }, take: 50, include: { warehouse: true } },
      stockLots: { where: { qty: { gt: 0 } }, include: { warehouse: true } },
      stockSerials: { take: 50 },
    },
  })
  if (!product) notFound()
  return (
    <div className="space-y-6">
      <Link href="/admin/stock/cards" className="text-sm underline">
        ← Kartlar
      </Link>
      <h1 className="text-2xl font-bold">{product.name}</h1>
      <p className="text-sm text-slate-500">
        SKU {product.sku || '—'} · {product.unit} · KDV %{Math.round(product.vatRate * 100)} · {product.isActive ? 'Aktif' : 'Pasif'}
      </p>
      <CardEditor product={product} />
      <BarcodePanel productId={product.id} barcodes={product.barcodes} sku={product.sku || product.id} />
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="font-semibold">Depo bakiyeleri</h2>
        <ul className="mt-2 text-sm">
          {product.stockBalances.map((b) => (
            <li key={b.id} className="flex justify-between border-b py-1">
              <span>{b.warehouse.name}</span>
              <span>
                eldeki {b.onHand} · rezerve {b.reserved} · yolda {b.inbound} · kullanılabilir {b.onHand - b.reserved} · ort.{' '}
                {formatCurrency(b.avgCost)}
              </span>
            </li>
          ))}
        </ul>
      </section>
      {product.stockLots.length > 0 && (
        <section className="rounded-2xl border bg-white p-4">
          <h2 className="font-semibold">Lot / SKT (FEFO)</h2>
          <ul className="mt-2 text-sm">
            {product.stockLots.map((lot) => (
              <li key={lot.id}>
                {lot.lotCode} · {lot.qty} · SKT {lot.expiryDate ? formatDate(lot.expiryDate) : '—'} · {lot.warehouse.name}{' '}
                <Link href={`/admin/stock/reports?lot=${lot.lotCode}`} className="underline">
                  kime satıldı
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {product.stockSerials.length > 0 && (
        <section className="rounded-2xl border bg-white p-4 text-sm">
          <h2 className="font-semibold">Seri numaraları</h2>
          {product.stockSerials.map((s) => (
            <p key={s.id}>
              {s.serial} · {s.status}
            </p>
          ))}
        </section>
      )}
      <section className="rounded-2xl border bg-white p-4">
        <h2 className="font-semibold">Hareket föyü</h2>
        <table className="mt-2 w-full text-sm">
          <tbody>
            {product.stockMovements.map((m) => (
              <tr key={m.id} className="border-b">
                <td className="py-1">{formatDate(m.createdAt)}</td>
                <td>{m.kind}</td>
                <td>{m.quantity}</td>
                <td>{m.warehouse?.name}</td>
                <td>{m.documentNo}</td>
                <td>{m.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
