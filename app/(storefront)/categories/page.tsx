import Link from 'next/link'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { Card, CardContent } from '@/components/ui/card'

export const dynamic = 'force-dynamic'

export default async function CategoriesPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>

  const categories = await prisma.category.findMany({
    where: { tenantId: tenant.id, isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { products: true } } },
  })

  return (
    <div className="container mx-auto px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold">Kategoriler</h1>
      {categories.length === 0 ? (
        <p className="py-16 text-center text-gray-500">Henüz kategori yok.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => (
            <Link key={category.id} href={`/category/${category.slug}`}>
              <Card className="h-full transition-shadow hover:shadow-lg">
                <CardContent className="p-4 text-center">
                  {category.imageUrl ? (
                    <img src={category.imageUrl} alt={category.name} className="mb-3 h-40 w-full rounded-lg object-cover" />
                  ) : (
                    <div className="mb-3 flex h-40 w-full items-center justify-center rounded-lg bg-gray-200 text-5xl text-gray-400">📦</div>
                  )}
                  <h2 className="font-semibold">{category.name}</h2>
                  <p className="mt-1 text-sm text-gray-500">{category._count.products} ürün</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
