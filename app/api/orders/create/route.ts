import { NextRequest, NextResponse } from 'next/server'
import { generateOrderNumber } from '@/lib/utils'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { buildOrderAddressSnapshot } from '@/lib/order-address'
import { computeOrderTotals } from '@/lib/order-totals'
import { applyCoupon } from '@/lib/coupon'
import { reserveStock } from '@/lib/stock'
import { auth } from '@/lib/next-auth'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { assertSameOrigin } from '@/lib/csrf'
import { notifyOrder } from '@/lib/notify'

const CARD_METHODS = new Set(['card', 'iyzico', 'paytr', 'param', 'mock_card'])

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request)
    const tenant = await getTenantContext()
    if (!tenant || tenant.type === 'super-admin') {
      return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
    }
    if (!rateLimit(`order:${tenant.id}:${clientIp(request.headers)}`, 12, 60_000)) {
      return NextResponse.json({ error: 'Çok fazla deneme. Bir dakika bekleyin.' }, { status: 429 })
    }

    const body = await request.json()
    const session = await auth()
    const cartItems: Array<{ productId?: string; variantId?: string; quantity: number }> = body.items || []
    if (!cartItems.length) {
      return NextResponse.json({ error: 'Sepet boş' }, { status: 400 })
    }

    if (!body.distanceSales || !body.preInfo || !body.kvkk) {
      return NextResponse.json(
        { error: 'Mesafeli satış, ön bilgilendirme ve KVKK onayları zorunludur' },
        { status: 400 }
      )
    }

    const paymentMethod = String(body.paymentMethod || 'card')
    const shippingCostInput = Number(body.shippingCost)
    const couponCode = String(body.couponCode || '').trim().toUpperCase()

    const resolved: Array<{
      productId: string
      variantId: string | null
      productName: string
      variantName: string | null
      sku: string | null
      price: number
      quantity: number
      total: number
      imageUrl: string | null
      snapshot: Record<string, unknown>
    }> = []
    for (const item of cartItems) {
      if (!item.productId) continue
      const product = await prisma.product.findFirst({
        where: { id: item.productId, tenantId: tenant.id, isActive: true },
        include: { variants: true, images: { take: 1, orderBy: { sortOrder: 'asc' } } },
      })
      if (!product) continue
      const variant = item.variantId
        ? product.variants.find((row) => row.id === item.variantId && row.isActive)
        : null
      const price = variant?.price ?? product.price
      const quantity = Math.max(1, Number(item.quantity) || 1)
      resolved.push({
        productId: product.id,
        variantId: variant?.id || null,
        productName: product.name,
        variantName: variant?.name || null,
        sku: variant?.sku || product.sku || null,
        price,
        quantity,
        total: price * quantity,
        imageUrl: product.images[0]?.url || null,
        snapshot: {
          name: product.name,
          slug: product.slug,
          sku: variant?.sku || product.sku,
          variant: variant?.name || null,
          price,
          imageUrl: product.images[0]?.url || null,
        },
      })
    }

    if (!resolved.length) {
      return NextResponse.json({ error: 'Geçerli ürün yok' }, { status: 400 })
    }

    const subtotal = resolved.reduce((sum, item) => sum + item.price * item.quantity, 0)
    let discountAmount = 0
    let couponId: string | null = null
    if (couponCode) {
      const applied = await applyCoupon(tenant.id, couponCode, subtotal)
      if (!applied.ok) return NextResponse.json({ error: applied.error }, { status: 400 })
      discountAmount = applied.discount
      couponId = applied.coupon.id
    }

    const rules = await prisma.shippingRule.findMany({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: { priority: 'desc' },
    })
    const defaultShip = rules[0]?.cost ?? 29.9
    const totals = computeOrderTotals(
      resolved.map((item) => ({ price: item.price, quantity: item.quantity })),
      {
        discountAmount,
        shippingCost: Number.isFinite(shippingCostInput) ? shippingCostInput : undefined,
        defaultShippingCost: defaultShip,
        taxRate: tenant.settings?.taxRate ?? 0.2,
      }
    )

    const addressJson = buildOrderAddressSnapshot({
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
      addressLine1: body.addressLine1 || body.line1,
      addressLine2: body.addressLine2 || body.line2,
      il: body.il || body.city,
      ilce: body.ilce || body.district,
      postalCode: body.postalCode,
      country: body.country || 'Türkiye',
    })

    const isGuest = !session || session.user.role === 'CUSTOMER' ? !session : true
    const email = String(body.email || session?.user?.email || '').toLowerCase()
    if (!email) return NextResponse.json({ error: 'E-posta gerekli' }, { status: 400 })

    let customer = await prisma.customer.findFirst({
      where: { tenantId: tenant.id, email },
    })
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          tenantId: tenant.id,
          email,
          firstName: body.firstName,
          lastName: body.lastName,
          phone: body.phone,
        },
      })
    }

    const orderNumber = generateOrderNumber()
    const legalConsents = JSON.stringify({
      distanceSales: true,
      preInfo: true,
      kvkk: true,
      marketing: Boolean(body.marketing),
      acceptedAt: new Date().toISOString(),
      ip: clientIp(request.headers),
    })
    const snapshot = JSON.stringify({
      items: resolved.map((item) => item.snapshot),
      address: JSON.parse(addressJson),
      totals,
      paymentMethod,
      seller: tenant.seller,
    })

    const needsCard = CARD_METHODS.has(paymentMethod)
    const initialStatus = needsCard ? 'PENDING' : 'CONFIRMED'
    const paymentStatus = needsCard ? 'PENDING' : 'PENDING'

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          tenantId: tenant.id,
          customerId: customer.id,
          orderNumber,
          status: initialStatus,
          paymentStatus,
          paymentMethod,
          isGuest: Boolean(isGuest),
          stockReserved: true,
          customerEmail: email,
          customerName: `${body.firstName} ${body.lastName}`,
          customerPhone: body.phone,
          subtotal: totals.subtotal,
          shippingCost: totals.shippingCost,
          taxAmount: totals.taxAmount,
          discountAmount: totals.discountAmount,
          total: totals.total,
          shippingAddress: addressJson,
          billingAddress: addressJson,
          snapshot,
          legalConsents,
          couponCode: couponCode || null,
          items: {
            create: resolved.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              variantName: item.variantName,
              sku: item.sku,
              price: item.price,
              quantity: item.quantity,
              total: item.total,
            })),
          },
        },
      })
      await reserveStock(
        tx,
        tenant.id,
        created.id,
        resolved.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          name: item.productName,
        }))
      )
      if (couponId) {
        await tx.coupon.update({
          where: { id: couponId },
          data: { usageCount: { increment: 1 } },
        })
      }
      await tx.payment.create({
        data: {
          orderId: created.id,
          provider: paymentMethod,
          method: paymentMethod,
          amount: totals.total,
          currency: tenant.settings.currency,
          status: 'PENDING',
        },
      })
      await tx.orderStatusHistory.create({
        data: { orderId: created.id, status: created.status, note: 'Sipariş oluşturuldu' },
      })
      return created
    })

    await notifyOrder(tenant.id, {
      to: email,
      subject: `Sipariş alındı ${order.orderNumber}`,
      body: needsCard
        ? `${order.orderNumber} için ödeme bekleniyor.`
        : `${order.orderNumber} alındı. Ödeme yöntemi: ${paymentMethod}.`,
    })

    return NextResponse.json({
      success: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      requiresPayment: needsCard,
      paymentStatus: order.paymentStatus,
    })
  } catch (error) {
    console.error('Order creation error:', error)
    const message = error instanceof Error ? error.message : 'Sipariş oluşturulamadı'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
