import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function ContactPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>

  const record = await prisma.tenant.findUnique({
    where: { id: tenant.id },
    select: { contactEmail: true, contactPhone: true, address: true, contactPerson: true },
  })
  const page = await prisma.page.findFirst({
    where: { tenantId: tenant.id, slug: 'contact', isActive: true },
  })

  return (
    <article className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">{page?.title || 'İletişim'}</h1>
      <p className="mt-6 whitespace-pre-wrap leading-relaxed text-gray-700">
        {page?.content || `${tenant.name} ile sipariş ve ürün soruları için aşağıdaki kanallardan ulaşabilirsiniz.`}
      </p>
      <dl className="mt-8 space-y-3 text-sm">
        {record?.contactPerson && <div><dt className="text-gray-500">Yetkili</dt><dd className="font-medium">{record.contactPerson}</dd></div>}
        {record?.contactPhone && <div><dt className="text-gray-500">Telefon</dt><dd className="font-medium">{record.contactPhone}</dd></div>}
        {record?.contactEmail && <div><dt className="text-gray-500">E-posta</dt><dd className="font-medium">{record.contactEmail}</dd></div>}
        {record?.address && <div><dt className="text-gray-500">Adres</dt><dd className="font-medium">{record.address}</dd></div>}
      </dl>
    </article>
  )
}
