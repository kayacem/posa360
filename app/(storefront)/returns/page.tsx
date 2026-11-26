import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function ReturnsPolicyPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>
  const page = await prisma.page.findFirst({
    where: { tenantId: tenant.id, slug: 'returns', isActive: true },
  })
  return (
    <article className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">{page?.title || 'İptal ve iade'}</h1>
      <p className="mt-6 whitespace-pre-wrap leading-relaxed text-gray-700">
        {page?.content || 'Teslimattan sonra 14 gün içinde, kullanılmamış ve etiketi duran ürünler iade edilebilir. İade talebi hesabınızdaki siparişten açılır. Onaydan sonra ürün bize ulaşınca ücret iade edilir.'}
      </p>
    </article>
  )
}
