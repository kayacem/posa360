import Link from 'next/link'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'

export type GridProduct = {
  id: string
  slug: string
  name: string
  shortDesc: string | null
  price: number
  compareAtPrice: number | null
  stock: number
  trackInventory: boolean
  images: { url: string; altText: string | null }[]
}

export function ProductGrid({
  products,
  currency,
  primaryColor,
  secondaryColor,
}: {
  products: GridProduct[]
  currency: string
  primaryColor: string
  secondaryColor: string
}) {
  if (products.length === 0) {
    return <p className="py-16 text-center text-gray-500">Bu listede ürün yok.</p>
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => {
        const image = product.images[0]
        const hasDiscount = product.compareAtPrice != null && product.compareAtPrice > product.price
        const inStock = !product.trackInventory || product.stock > 0
        return (
          <Link key={product.id} href={`/product/${product.slug}`}>
            <Card className="group flex h-full flex-col transition-shadow hover:shadow-xl">
              <CardContent className="p-0">
                {image ? (
                  <img
                    src={image.url}
                    alt={image.altText || product.name}
                    className="h-64 w-full rounded-t-lg object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-64 w-full items-center justify-center rounded-t-lg bg-gray-200 text-6xl text-gray-400">
                    📦
                  </div>
                )}
                <div className="p-4">
                  <h3 className="mb-2 line-clamp-2 font-semibold transition-colors group-hover:text-blue-600">
                    {product.name}
                  </h3>
                  {product.shortDesc && (
                    <p className="mb-3 line-clamp-2 text-sm text-gray-600">{product.shortDesc}</p>
                  )}
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold">{formatCurrency(product.price, currency)}</span>
                    {hasDiscount && (
                      <span className="text-sm text-gray-500 line-through">
                        {formatCurrency(product.compareAtPrice!, currency)}
                      </span>
                    )}
                  </div>
                  {hasDiscount && (
                    <Badge variant="destructive" className="mt-2">
                      %{Math.round((1 - product.price / product.compareAtPrice!) * 100)} İndirim
                    </Badge>
                  )}
                  <Badge variant={inStock ? 'success' : 'outline'} className="ml-2 mt-2">
                    {inStock ? 'Stokta' : 'Tükendi'}
                  </Badge>
                </div>
              </CardContent>
              <CardFooter className="mt-auto">
                <Button className="w-full" style={{ backgroundColor: primaryColor, color: secondaryColor }}>
                  İncele
                </Button>
              </CardFooter>
            </Card>
          </Link>
        )
      })}
    </div>
  )
}
