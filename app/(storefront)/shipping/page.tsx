import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function ShippingPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>
  const page = await prisma.page.findFirst({
    where: { tenantId: tenant.id, slug: 'shipping', isActive: true },
  })
  return (
    <article className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">{page?.title || 'Kargo ve teslimat'}</h1>
      <p className="mt-6 whitespace-pre-wrap leading-relaxed text-gray-700">
        {page?.content || 'Siparişler 1 iş günü içinde kargoya verilir. Teslimat genellikle 2-4 iş günüdür. 500 TL ve üzeri siparişlerde kargo ücretsizdir. Altındaki siparişlerde kargo ücreti 29,90 TL’dir.'}
      </p>
    </article>
  )
}
