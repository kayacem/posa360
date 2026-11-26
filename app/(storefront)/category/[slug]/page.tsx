import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { ProductGrid } from '@/components/storefront/ProductGrid'

export const dynamic = 'force-dynamic'

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>

  const { slug } = await params
  const category = await prisma.category.findFirst({
    where: { tenantId: tenant.id, slug, isActive: true },
  })
  if (!category) notFound()

  const products = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      isActive: true,
      categories: { some: { categoryId: category.id } },
    },
    include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="container mx-auto px-4 py-10">
      <Link href="/categories" className="text-sm font-semibold text-[#5540d7]">← Kategoriler</Link>
      <h1 className="mt-2 text-3xl font-bold">{category.name}</h1>
      {category.description && <p className="mt-2 max-w-2xl text-gray-600">{category.description}</p>}
      <div className="mt-8">
        <ProductGrid
          products={products}
          currency={tenant.settings.currency}
          primaryColor={tenant.settings.primaryColor}
          secondaryColor={tenant.settings.secondaryColor}
        />
      </div>
    </div>
  )
}
