import { NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'

function xmlEscape(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function GET() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') {
    return new NextResponse('not found', { status: 404 })
  }
  const products = await prisma.product.findMany({
    where: { tenantId: tenant.id, isActive: true },
    include: { images: { take: 1, orderBy: { sortOrder: 'asc' } }, brand: true },
    take: 5000,
  })
  const host = tenant.customDomain || `${tenant.slug}.posa360.com`
  const items = products
    .map((product) => {
      const link = `https://${host}/product/${product.slug}`
      const image = product.images[0]?.url || ''
      return `<item>
        <g:id>${xmlEscape(product.sku || product.id)}</g:id>
        <g:title>${xmlEscape(product.name)}</g:title>
        <g:description>${xmlEscape(product.shortDesc || product.description || product.name)}</g:description>
        <g:link>${xmlEscape(link)}</g:link>
        <g:image_link>${xmlEscape(image)}</g:image_link>
        <g:availability>${!product.trackInventory || product.stock > 0 ? 'in stock' : 'out of stock'}</g:availability>
        <g:price>${product.price.toFixed(2)} TRY</g:price>
        <g:brand>${xmlEscape(product.brand?.name || tenant.name)}</g:brand>
        <g:condition>new</g:condition>
      </item>`
    })
    .join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${xmlEscape(tenant.name)}</title>
    <link>https://${host}</link>
    ${items}
  </channel>
</rss>`
  return new NextResponse(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
