import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { permissionDeniedResponse, requireTenantPermission } from '@/lib/permissions'
import { productSearchText } from '@/lib/product-search'

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  let ctx
  try {
    ctx = await requireTenantPermission('products')
  } catch (error) {
    return permissionDeniedResponse(error)
  }
  try {
    const tenantContext = await getTenantContext()
    if (!tenantContext || tenantContext.id !== ctx.tenantId) {
      return NextResponse.json({ error: 'Tenant bulunamadı' }, { status: 404 })
    }

    const owned = await prisma.product.findFirst({
      where: { id: (await context.params).id, tenantId: tenantContext.id },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: 'Ürün bulunamadı' }, { status: 404 })
    }

    const data = await req.json()

    await prisma.product.update({
      where: { id: (await context.params).id },
      data: {
        name: data.name,
        slug: data.slug,
        sku: data.sku,
        description: data.description,
        price: data.price,
        stock: data.stock,
        brandId: data.brandId || null,
        isActive: data.isActive,
        isFeatured: data.isFeatured,
        attributes: data.attributes ? JSON.stringify(data.attributes) : undefined,
        searchText: productSearchText({
          name: data.name,
          sku: data.sku,
          description: data.description,
        }),
      },
    })

    await prisma.productCategory.deleteMany({ where: { productId: (await context.params).id } })
    if (data.categoryId) {
      await prisma.productCategory.create({
        data: { productId: (await context.params).id, categoryId: data.categoryId },
      })
    }

    await prisma.productImage.deleteMany({ where: { productId: (await context.params).id } })
    for (const img of data.images || []) {
      await prisma.productImage.create({
        data: { productId: (await context.params).id, url: img.url, sortOrder: img.sortOrder },
      })
    }

    await prisma.productVariant.deleteMany({ where: { productId: (await context.params).id } })
    for (const v of data.variants || []) {
      if (v.name) {
        await prisma.productVariant.create({
          data: {
            productId: (await context.params).id,
            name: String(v.name),
            sku: String(v.sku || ''),
            price: parseFloat(String(v.price)),
            stock: parseInt(String(v.stock || '0')),
            isActive: Boolean(v.isActive ?? true),
            options: v.options ? String(v.options) : '{}',
          },
        })
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
