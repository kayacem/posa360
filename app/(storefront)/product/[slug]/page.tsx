import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { notFound } from 'next/navigation'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { ProductImages } from '@/components/product/ProductImages'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Truck, RotateCcw, Shield } from 'lucide-react'
import Link from 'next/link'
import { ProductGrid } from '@/components/storefront/ProductGrid'
import { FavoriteButton } from '@/components/storefront/FavoriteButton'
import { ReviewForm } from '@/components/storefront/ReviewForm'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tenant = await getTenantContext()
  const { slug } = await params
  if (!tenant) return {}
  const product = await prisma.product.findFirst({
    where: { tenantId: tenant.id, slug, isActive: true },
  })
  if (!product) return {}
  return {
    title: product.metaTitle || `${product.name} | ${tenant.name}`,
    description: product.metaDescription || product.shortDesc || product.description || product.name,
    openGraph: { title: product.name, description: product.shortDesc || undefined },
  }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') notFound()

  const { slug } = await params
  const product = await prisma.product.findFirst({
    where: { tenantId: tenant.id, slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: 'asc' } },
      variants: { where: { isActive: true } },
      brand: true,
      categories: { include: { category: true } },
      reviews: {
        where: { isApproved: true },
        include: { customer: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  })
  if (!product) notFound()

  const categoryIds = product.categories.map((row) => row.categoryId)
  const similar = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      isActive: true,
      id: { not: product.id },
      ...(categoryIds.length ? { categories: { some: { categoryId: { in: categoryIds } } } } : {}),
    },
    include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
    take: 4,
  })

  const hasDiscount = product.compareAtPrice != null && product.compareAtPrice > product.price
  const discountPercentage = hasDiscount
    ? Math.round((1 - product.price / product.compareAtPrice!) * 100)
    : 0
  const inStock = !product.trackInventory || product.stock > 0 || product.variants.some((v) => v.stock > 0)
  const host = tenant.customDomain || `${tenant.slug}.posa360.com`
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDesc || product.description,
    sku: product.sku,
    image: product.images.map((img) => img.url),
    brand: product.brand ? { '@type': 'Brand', name: product.brand.name } : undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: tenant.settings.currency,
      price: product.price,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `https://${host}/product/${product.slug}`,
    },
    aggregateRating:
      product.reviews.length > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: (
              product.reviews.reduce((sum, review) => sum + review.rating, 0) / product.reviews.length
            ).toFixed(1),
            reviewCount: product.reviews.length,
          }
        : undefined,
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="mb-2 text-sm text-gray-500">
        {product.categories.map((row) => (
          <Link key={row.categoryId} href={`/category/${row.category.slug}`} className="mr-2 hover:underline">
            {row.category.name}
          </Link>
        ))}
      </div>
      <div className="mb-12 grid gap-8 md:grid-cols-2">
        <ProductImages images={product.images.map((image) => ({ url: image.url, altText: image.altText || product.name }))} />
        <div>
          <div className="mb-2 flex items-start justify-between gap-3">
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <FavoriteButton productId={product.id} />
          </div>
          {product.brand && <p className="mb-3 text-sm text-gray-500">{product.brand.name}</p>}
          <div className="mb-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{formatCurrency(product.price, tenant.settings.currency)}</span>
            {hasDiscount && (
              <>
                <span className="text-xl text-gray-500 line-through">
                  {formatCurrency(product.compareAtPrice!, tenant.settings.currency)}
                </span>
                <Badge variant="destructive">%{discountPercentage} İndirim</Badge>
              </>
            )}
          </div>
          <Badge variant={inStock ? 'success' : 'outline'} className="mb-6">
            {inStock ? (product.trackInventory ? `Stokta ${product.stock} adet` : 'Stokta') : 'Stokta yok'}
          </Badge>
          {product.shortDesc && <p className="mb-6 leading-relaxed text-gray-700">{product.shortDesc}</p>}
          <AddToCartButton
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              imageUrl: product.images[0]?.url,
              sku: product.sku || undefined,
            }}
            variants={
              product.hasVariants
                ? product.variants.map((variant) => ({
                    id: variant.id,
                    name: variant.name,
                    price: variant.price ?? product.price,
                    stock: variant.stock,
                    options: variant.options,
                  }))
                : undefined
            }
            tenantColor={tenant.settings.primaryColor}
          />
          <div className="mt-8 space-y-4 border-t pt-8">
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-5 w-5 text-blue-600" />
              <div>
                <p className="font-semibold">Hızlı kargo</p>
                <p className="text-sm text-gray-600">2-4 iş günü içinde teslimat</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RotateCcw className="mt-0.5 h-5 w-5 text-green-600" />
              <div>
                <p className="font-semibold">14 gün cayma hakkı</p>
                <p className="text-sm text-gray-600">
                  <Link href="/yasal/iade" className="underline">
                    İade politikası
                  </Link>
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="mt-0.5 h-5 w-5 text-purple-600" />
              <div>
                <p className="font-semibold">3D Secure ödeme</p>
                <p className="text-sm text-gray-600">Kart verisi mağaza sunucusunda tutulmaz</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {product.description && (
        <Card className="mb-8 p-6">
          <h2 className="mb-4 text-2xl font-bold">Ürün açıklaması</h2>
          <p className="whitespace-pre-wrap text-gray-700">{product.description}</p>
        </Card>
      )}
      <Card className="mb-8 p-6">
        <h2 className="mb-4 text-2xl font-bold">Yorumlar ({product.reviews.length})</h2>
        <div className="space-y-4">
          {product.reviews.map((review) => (
            <div key={review.id} className="border-b pb-3 last:border-0">
              <p className="font-medium">
                {review.customer.firstName} · {'★'.repeat(review.rating)}
              </p>
              {review.title && <p className="text-sm font-semibold">{review.title}</p>}
              {review.comment && <p className="text-sm text-gray-700">{review.comment}</p>}
            </div>
          ))}
          {product.reviews.length === 0 && <p className="text-sm text-gray-500">Henüz onaylı yorum yok.</p>}
        </div>
        <ReviewForm productId={product.id} />
      </Card>
      {similar.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-bold">Benzer ürünler</h2>
          <ProductGrid
            products={similar}
            currency={tenant.settings.currency}
            primaryColor={tenant.settings.primaryColor}
            secondaryColor={tenant.settings.secondaryColor}
          />
        </section>
      )}
    </div>
  )
}
