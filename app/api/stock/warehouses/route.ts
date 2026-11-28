import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const body = await req.json()
    if (body.location) {
      const loc = await prisma.warehouseLocation.create({
        data: {
          warehouseId: body.warehouseId,
          code: body.code,
          aisle: body.aisle || '',
          shelf: body.shelf || '',
          bin: body.bin || '',
        },
      })
      return NextResponse.json({ success: true, location: loc })
    }
    if (body.id) {
      const row = await prisma.warehouse.update({
        where: { id: body.id },
        data: {
          name: body.name,
          kind: body.kind,
          address: body.address || '',
          allowNegative: Boolean(body.allowNegative),
          isActive: body.isActive !== false,
        },
      })
      return NextResponse.json({ success: true, warehouse: row })
    }
    const row = await prisma.warehouse.create({
      data: {
        tenantId: ctx.tenantId,
        code: String(body.code || 'DPO').toUpperCase(),
        name: body.name,
        kind: body.kind || 'MAIN',
        address: body.address || '',
        allowNegative: Boolean(body.allowNegative),
      },
    })
    return NextResponse.json({ success: true, warehouse: row })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
