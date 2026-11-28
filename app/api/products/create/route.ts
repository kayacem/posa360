import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { permissionDeniedResponse, requireTenantPermission } from '@/lib/permissions'
import { productSearchText } from '@/lib/product-search'

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireTenantPermission('products')

    const tenantContext = await getTenantContext()
    if (!tenantContext || tenantContext.id !== ctx.tenantId) {
      return NextResponse.json({ error: 'Tenant bulunamadı' }, { status: 404 })
    }

    const data = await req.json()

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantContext.id } })
    const productCount = await prisma.product.count({ where: { tenantId: tenantContext.id } })
    if (tenant && productCount >= tenant.maxProducts) {
      return NextResponse.json(
        { error: `Ürün limiti doldu (${tenant.maxProducts}). Paketinizi yükseltin.` },
        { status: 400 }
      )
    }

    const product = await prisma.product.create({
      data: {
        tenantId: tenantContext.id,
        name: data.name,
        slug: data.slug,
        sku: data.sku,
        description: data.description || '',
        price: data.price,
        stock: data.stock,
        brandId: data.brandId || null,
        isActive: data.isActive ?? true,
        isFeatured: false,
        attributes: data.attributes ? JSON.stringify(data.attributes) : '{}',
        searchText: productSearchText({
          name: data.name,
          sku: data.sku,
          description: data.description || '',
        }),
      },
    })

    if (data.categoryId) {
      await prisma.productCategory.create({
        data: {
          productId: product.id,
          categoryId: data.categoryId,
        },
      })
    }

    return NextResponse.json({ success: true, product })
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED' || error?.message === 'FORBIDDEN') {
      return permissionDeniedResponse(error)
    }
    console.error('Product creation error:', error)
    return NextResponse.json(
      { error: error.message || 'Ürün oluşturulamadı' },
      { status: 500 }
    )
  }
}
