import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { foldTr, fuzzyMatch } from '@/lib/turkish'
import { rateLimit, clientIp } from '@/lib/rate-limit'

export async function GET(req: NextRequest) {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') {
    return NextResponse.json({ items: [] })
  }
  if (!rateLimit(`search:${clientIp(req.headers)}`, 60, 60_000)) {
    return NextResponse.json({ items: [] }, { status: 429 })
  }
  const q = req.nextUrl.searchParams.get('q')?.trim() || ''
  if (q.length < 2) return NextResponse.json({ items: [] })
  const folded = foldTr(q)

  const rows = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      isActive: true,
      OR: [
        { searchText: { contains: folded, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ],
    },
    include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
    take: 24,
  })

  const extra = rows.length < 8
    ? await prisma.product.findMany({
        where: { tenantId: tenant.id, isActive: true },
        include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
        take: 80,
      })
    : []

  const merged = [...rows]
  for (const product of extra) {
    if (merged.some((row) => row.id === product.id)) continue
    if (fuzzyMatch(q, `${product.name} ${product.sku || ''} ${product.searchText}`)) merged.push(product)
  }

  return NextResponse.json({
    items: merged.slice(0, 8).map((product) => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images[0]?.url || null,
    })),
  })
}
