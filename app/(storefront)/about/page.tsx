import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function AboutPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>

  const page = await prisma.page.findFirst({
    where: { tenantId: tenant.id, slug: 'about', isActive: true },
  })
  const fallback = tenant.slug === 'ornek'
    ? `${tenant.name}, elbise, çanta ve aksesuardan oluşan küçük bir butik koleksiyonudur. Ürünler özenle seçilir, siparişler tek panelden hazırlanır.`
    : `${tenant.name}, POSA360 üzerinde satış yapan bir mağazadır.`

  return (
    <article className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">{page?.title || 'Hakkımızda'}</h1>
      <p className="mt-6 whitespace-pre-wrap leading-relaxed text-gray-700">{page?.content || fallback}</p>
    </article>
  )
}
