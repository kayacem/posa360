import type { MetadataRoute } from 'next'
import { getTenantContext } from '@/lib/tenant'
import { publicMarketingOrigin } from '@/lib/platform'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const tenant = await getTenantContext().catch(() => null)
  if (tenant?.type === 'storefront') {
    const host = tenant.customDomain || `${tenant.slug}.posa360.com`
    return {
      rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/checkout', '/account'] }],
      sitemap: `https://${host}/sitemap.xml`,
    }
  }
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: `${publicMarketingOrigin()}/sitemap.xml`,
  }
}
