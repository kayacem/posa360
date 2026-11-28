import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { productSearchText } from '@/lib/product-search'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('products')
    const body = await req.json()
    await prisma.product.updateMany({
      where: { id: body.id, tenantId: ctx.tenantId },
      data: {
        name: body.name,
        sku: body.sku,
        unit: body.unit,
        purchaseUnit: body.purchaseUnit,
        salesUnit: body.salesUnit,
        unitFactor: Number(body.unitFactor) || 1,
        unitConversions: body.unitConversions || '[]',
        vatRate: Number(body.vatRate) || 0.2,
        minStock: Number(body.minStock) || 0,
        maxStock: body.maxStock == null ? null : Number(body.maxStock),
        safetyStock: Number(body.safetyStock) || 0,
        reorderPoint: Number(body.reorderPoint) || 0,
        reorderQty: Number(body.reorderQty) || 0,
        costPrice: Number(body.costPrice) || 0,
        price: Number(body.price) || 0,
        isActive: body.isActive !== false,
        serialTracked: Boolean(body.serialTracked),
        lotTracked: Boolean(body.lotTracked),
        expiryTracked: Boolean(body.expiryTracked),
        searchText: productSearchText({ name: body.name, sku: body.sku }),
      },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
