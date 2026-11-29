import type { MetadataRoute } from 'next'
import { publicMarketingOrigin } from '@/lib/platform'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tenant = await getTenantContext().catch(() => null)
  const now = new Date()
  if (tenant?.type === 'storefront') {
    const host = tenant.customDomain || `${tenant.slug}.posa360.com`
    const base = `https://${host}`
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: { tenantId: tenant.id, isActive: true },
        select: { slug: true, updatedAt: true },
        take: 5000,
      }),
      prisma.category.findMany({
        where: { tenantId: tenant.id, isActive: true },
        select: { slug: true },
      }),
    ])
    const staticPaths = ['', '/products', '/categories', '/about', '/contact', '/shipping', '/yasal/iade', '/yasal/kvkk']
    return [
      ...staticPaths.map((path) => ({
        url: `${base}${path || '/'}`,
        lastModified: now,
        changeFrequency: 'daily' as const,
        priority: path === '' ? 1 : 0.7,
      })),
      ...categories.map((category) => ({
        url: `${base}/category/${category.slug}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      })),
      ...products.map((product) => ({
        url: `${base}/product/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      })),
    ]
  }

  const base = publicMarketingOrigin()
  const paths = ['', '/paketler', '/basvuru', '/iletisim', '/kvkk', '/gizlilik', '/mesafeli-satis']
  return paths.map((path) => ({
    url: `${base}${path || '/'}`,
    lastModified: now,
    changeFrequency: path === '' || path === '/paketler' ? 'weekly' : 'monthly',
    priority: path === '' ? 1 : path === '/paketler' ? 0.9 : 0.5,
  }))
}
