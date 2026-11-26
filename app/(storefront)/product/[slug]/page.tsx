import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { notFound } from 'next/navigation'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { ProductImages } from '@/components/product/ProductImages'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Truck, RotateCcw, Shield } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') notFound()

  const { slug } = await params
  const product = await prisma.product.findFirst({
    where: { tenantId: tenant.id, slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: 'asc' } },
      variants: { where: { isActive: true } },
    },
  })
  if (!product) notFound()

  const hasDiscount = product.compareAtPrice != null && product.compareAtPrice > product.price
  const discountPercentage = hasDiscount
    ? Math.round((1 - product.price / product.compareAtPrice!) * 100)
    : 0
  const inStock = !product.trackInventory || product.stock > 0

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-12 grid gap-8 md:grid-cols-2">
        <ProductImages images={product.images.map((image) => ({ url: image.url, altText: image.altText || product.name }))} />
        <div>
          <h1 className="mb-4 text-3xl font-bold">{product.name}</h1>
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
            {inStock ? `Stokta ${product.stock} adet` : 'Stokta yok'}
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
            variants={product.hasVariants ? product.variants.map((variant) => ({
              id: variant.id,
              name: variant.name,
              price: variant.price ?? product.price,
              stock: variant.stock,
              options: variant.options,
            })) : undefined}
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
                <p className="font-semibold">Kolay iade</p>
                <p className="text-sm text-gray-600">14 gün içinde iade</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="mt-0.5 h-5 w-5 text-purple-600" />
              <div>
                <p className="font-semibold">Güvenli alışveriş</p>
                <p className="text-sm text-gray-600">Ödeme sayfası şifreli bağlantı kullanır</p>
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
    </div>
  )
}
