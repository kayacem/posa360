import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { ProductGrid } from '@/components/storefront/ProductGrid'
import { foldTr } from '@/lib/turkish'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 24

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    category?: string
    brand?: string
    min?: string
    max?: string
    sort?: string
    page?: string
    attr?: string
  }>
}) {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>

  const params = await searchParams
  const query = params.q?.trim() || ''
  const folded = foldTr(query)
  const page = Math.max(1, Number(params.page) || 1)
  const min = params.min ? Number(params.min) : undefined
  const max = params.max ? Number(params.max) : undefined
  const sort = params.sort || 'new'

  const [categories, brands] = await Promise.all([
    prisma.category.findMany({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.brand.findMany({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: { name: 'asc' },
    }),
  ])

  const where = {
    tenantId: tenant.id,
    isActive: true,
    ...(query
      ? {
          OR: [
            { searchText: { contains: folded, mode: 'insensitive' as const } },
            { name: { contains: query, mode: 'insensitive' as const } },
            { sku: { contains: query, mode: 'insensitive' as const } },
          ],
        }
      : {}),
    ...(params.category
      ? { categories: { some: { category: { slug: params.category } } } }
      : {}),
    ...(params.brand ? { brand: { slug: params.brand } } : {}),
    ...(min != null || max != null
      ? { price: { ...(min != null ? { gte: min } : {}), ...(max != null ? { lte: max } : {}) } }
      : {}),
    ...(params.attr ? { attributes: { contains: params.attr } } : {}),
  }

  const orderBy =
    sort === 'price_asc'
      ? { price: 'asc' as const }
      : sort === 'price_desc'
        ? { price: 'desc' as const }
        : sort === 'name'
          ? { name: 'asc' as const }
          : { createdAt: 'desc' as const }

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ])
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  function href(next: Record<string, string | undefined>) {
    const sp = new URLSearchParams()
    const merged = { ...params, ...next }
    Object.entries(merged).forEach(([key, value]) => {
      if (value) sp.set(key, value)
    })
    return `/products?${sp.toString()}`
  }

  return (
    <div className="container mx-auto px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Ürünler</h1>
          <p className="mt-1 text-sm text-gray-500">{total} ürün</p>
        </div>
        <form action="/products" className="flex gap-2">
          {params.category ? <input type="hidden" name="category" value={params.category} /> : null}
          <input
            name="q"
            defaultValue={query}
            placeholder="Ürün, marka, SKU (ı/i, ş/s)"
            className="w-64 rounded-lg border px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-[#16131f] px-4 py-2 text-sm font-semibold text-[#c8f24a]">Ara</button>
        </form>
      </div>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="space-y-6 text-sm">
          <div>
            <p className="mb-2 font-semibold">Kategori</p>
            <ul className="space-y-1">
              <li>
                <Link href={href({ category: undefined, page: '1' })} className={!params.category ? 'font-semibold' : ''}>
                  Tümü
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={href({ category: category.slug, page: '1' })}
                    className={params.category === category.slug ? 'font-semibold' : 'text-gray-600'}
                  >
                    {category.parentId ? '— ' : ''}
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {brands.length > 0 && (
            <div>
              <p className="mb-2 font-semibold">Marka</p>
              <ul className="space-y-1">
                {brands.map((brand) => (
                  <li key={brand.id}>
                    <Link
                      href={href({ brand: params.brand === brand.slug ? undefined : brand.slug, page: '1' })}
                      className={params.brand === brand.slug ? 'font-semibold' : 'text-gray-600'}
                    >
                      {brand.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <form action="/products" className="space-y-2">
            {query ? <input type="hidden" name="q" value={query} /> : null}
            {params.category ? <input type="hidden" name="category" value={params.category} /> : null}
            <p className="font-semibold">Fiyat</p>
            <div className="flex gap-2">
              <input name="min" defaultValue={params.min || ''} placeholder="Min" className="w-20 rounded border px-2 py-1" />
              <input name="max" defaultValue={params.max || ''} placeholder="Max" className="w-20 rounded border px-2 py-1" />
            </div>
            <button className="text-xs font-semibold underline">Uygula</button>
          </form>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-end gap-2 text-sm">
            <span className="text-gray-500">Sırala</span>
            {[
              ['new', 'Yeni'],
              ['price_asc', 'Fiyat artan'],
              ['price_desc', 'Fiyat azalan'],
              ['name', 'Ad'],
            ].map(([value, label]) => (
              <Link
                key={value}
                href={href({ sort: value, page: '1' })}
                className={`rounded-full px-3 py-1 ${sort === value ? 'bg-black text-white' : 'border'}`}
              >
                {label}
              </Link>
            ))}
          </div>
          <ProductGrid
            products={products}
            currency={tenant.settings.currency}
            primaryColor={tenant.settings.primaryColor}
            secondaryColor={tenant.settings.secondaryColor}
          />
          {pages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={href({ page: String(n) })}
                  className={`grid h-9 w-9 place-items-center rounded ${n === page ? 'bg-black text-white' : 'border'}`}
                >
                  {n}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
