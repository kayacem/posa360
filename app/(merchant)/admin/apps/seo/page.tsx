import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export default async function SeoPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>

  const [products, pages, categories] = await Promise.all([
    prisma.product.count({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.page.count({ where: { tenantId: tenant.id, isActive: true } }),
    prisma.category.count({ where: { tenantId: tenant.id, isActive: true } }),
  ])
  const missingMeta = await prisma.product.count({
    where: { tenantId: tenant.id, isActive: true, OR: [{ metaTitle: null }, { metaTitle: '' }] },
  })
  const score = Math.max(20, 100 - missingMeta * 4)

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Site SEO check</h1>
      <p className="mt-1 text-sm text-neutral-500">{tenant.slug}.posa360.com ve bağlı alan adı.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          ['Skor', String(score)],
          ['Ürün', String(products)],
          ['Kategori', String(categories)],
          ['Sayfa', String(pages)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-black/5 bg-white p-4">
            <p className="text-xs uppercase text-neutral-400">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-neutral-600">
        {missingMeta} üründe başlık (meta) boş. Ürün kartına başlık ve açıklama yazınca skor yükselir.
      </p>
    </div>
  )
}
