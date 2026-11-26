import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { ProductGrid } from '@/components/storefront/ProductGrid'

export const dynamic = 'force-dynamic'

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>

  const { q } = await searchParams
  const query = q?.trim() || ''
  const products = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      isActive: true,
      ...(query ? { name: { contains: query, mode: 'insensitive' } } : {}),
    },
    include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="container mx-auto px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Ürünler</h1>
          <p className="mt-1 text-sm text-gray-500">{products.length} ürün</p>
        </div>
        <form action="/products" className="flex gap-2">
          <input
            name="q"
            defaultValue={query}
            placeholder="Ürün ara"
            className="w-56 rounded-lg border px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-[#16131f] px-4 py-2 text-sm font-semibold text-[#c8f24a]">Ara</button>
        </form>
      </div>
      <ProductGrid
        products={products}
        currency={tenant.settings.currency}
        primaryColor={tenant.settings.primaryColor}
        secondaryColor={tenant.settings.secondaryColor}
      />
    </div>
  )
}
