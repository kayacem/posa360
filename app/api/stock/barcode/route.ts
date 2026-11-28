import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import { ean13Svg, makeEan13, makeInternalCode, qrSvg } from '@/lib/barcode'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('products')
    const body = await req.json()
    const product = await prisma.product.findFirst({ where: { id: body.productId, tenantId: ctx.tenantId } })
    if (!product) return NextResponse.json({ error: 'Ürün yok' }, { status: 404 })
    const kind = body.kind === 'EAN13' ? 'EAN13' : body.kind === 'QR' ? 'QR' : 'INTERNAL'
    const code =
      body.code ||
      (kind === 'EAN13' ? makeEan13(product.sku || product.id) : makeInternalCode(product.sku || product.name))
    const row = await prisma.productBarcode.create({
      data: { tenantId: ctx.tenantId, productId: product.id, variantId: body.variantId || null, code, kind },
    })
    if (!product.barcode) {
      await prisma.product.update({ where: { id: product.id }, data: { barcode: code } })
    }
    return NextResponse.json({
      success: true,
      barcode: row,
      svg: kind === 'QR' ? qrSvg(code) : ean13Svg(kind === 'EAN13' ? code : makeEan13(code)),
      qr: qrSvg(code),
    })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Barkod üretilemedi' }, { status: 400 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireStock('warehouse')
    const code = req.nextUrl.searchParams.get('code') || ''
    const row = await prisma.productBarcode.findFirst({
      where: { tenantId: ctx.tenantId, code },
      include: { product: { include: { stockBalances: true } } },
    })
    if (!row) return NextResponse.json({ error: 'Barkod yok' }, { status: 404 })
    return NextResponse.json({ barcode: row, svg: ean13Svg(row.code.length === 13 ? row.code : makeEan13(row.code)), qr: qrSvg(row.code) })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
