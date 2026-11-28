import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { LabelPrinter } from '@/components/stock/LabelPrinter'

export default async function LabelsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const products = await prisma.product.findMany({
    where: { tenantId: tenant.id },
    include: { barcodes: true },
    orderBy: { name: 'asc' },
    take: 200,
  })
  return (
    <div>
      <h1 className="text-2xl font-bold">Etiket / barkod yazdır</h1>
      <p className="text-sm text-slate-500">EAN-13, iç barkod, QR. Zebra / tarayıcı için SVG şablon. Bir ürüne birden fazla barkod.</p>
      <LabelPrinter
        products={products.map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          barcode: p.barcode,
          codes: p.barcodes.map((b) => ({ code: b.code, kind: b.kind })),
        }))}
      />
    </div>
  )
}
