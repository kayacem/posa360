import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { postMovement } from '@/lib/stock'
import prisma from '@/lib/db'

async function postCount(tenantId: string, countId: string, userId?: string) {
  const count = await prisma.inventoryCount.findFirst({
    where: { id: countId, tenantId },
    include: { lines: true },
  })
  if (!count) throw new Error('Sayım yok')
  for (const line of count.lines) {
    if (line.counted == null) continue
    const diff = line.counted - line.expected
    if (diff === 0) continue
    await postMovement({
      tenantId,
      productId: line.productId,
      variantId: line.variantId,
      warehouseId: count.warehouseId,
      quantity: Math.abs(diff),
      kind: diff > 0 ? 'COUNT_PLUS' : 'COUNT_MINUS',
      documentNo: `SAY-${count.id.slice(-6)}`,
      note: 'Sayım farkı',
      userId,
    })
  }
  await prisma.inventoryCount.update({
    where: { id: count.id },
    data: { status: 'POSTED', postedAt: new Date() },
  })
  await prisma.stockSetting.upsert({
    where: { tenantId },
    update: { countingFrozen: false },
    create: { tenantId, countingFrozen: false },
  })
  return prisma.inventoryCount.findUnique({ where: { id: count.id }, include: { lines: true } })
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('warehouse')
    const body = await req.json()
    if (body.action === 'create' || !body.action) {
      const balances = await prisma.stockBalance.findMany({
        where: { tenantId: ctx.tenantId, warehouseId: body.warehouseId },
      })
      const countedMap = new Map<string, number>(
        (body.lines || []).map((l: { productId: string; countedQty?: number; counted?: number }) => [
          l.productId,
          Number(l.countedQty ?? l.counted ?? 0),
        ])
      )
      const source =
        balances.length > 0
          ? balances
          : (body.lines || []).map((l: { productId: string }) => ({ productId: l.productId, variantId: null, onHand: 0 }))
      const count = await prisma.inventoryCount.create({
        data: {
          tenantId: ctx.tenantId,
          warehouseId: body.warehouseId,
          freezeMoves: Boolean(body.freezeMoves || body.freeze),
          note: body.note || body.kind || '',
          userId: ctx.userId,
          status: 'COUNTING',
          lines: {
            create: source.map((row: { productId: string; variantId?: string | null; onHand?: number }) => ({
              productId: row.productId,
              variantId: row.variantId || null,
              expected: row.onHand || 0,
              counted: countedMap.has(row.productId) ? countedMap.get(row.productId)! : null,
            })),
          },
        },
      })
      if (body.freezeMoves || body.freeze) {
        await prisma.stockSetting.upsert({
          where: { tenantId: ctx.tenantId },
          update: { countingFrozen: true },
          create: { tenantId: ctx.tenantId, countingFrozen: true },
        })
      }
      if (body.post) {
        const posted = await postCount(ctx.tenantId, count.id, ctx.userId)
        return NextResponse.json({ success: true, count: posted })
      }
      return NextResponse.json({ success: true, count })
    }
    if (body.action === 'scan') {
      await prisma.inventoryCountLine.update({
        where: { id: body.lineId },
        data: { counted: Number(body.counted) },
      })
      return NextResponse.json({ success: true })
    }
    if (body.action === 'post') {
      const posted = await postCount(ctx.tenantId, body.id, ctx.userId)
      return NextResponse.json({ success: true, count: posted })
    }
    return NextResponse.json({ error: 'Bilinmeyen işlem' }, { status: 400 })
  } catch (error) {
    if (error instanceof Error && !['UNAUTHORIZED', 'FORBIDDEN'].includes(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return permissionDeniedResponse(error)
  }
}
