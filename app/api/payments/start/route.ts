import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { assertSameOrigin } from '@/lib/csrf'
import { clientIp } from '@/lib/rate-limit'
import {
  createIyzicoCheckout,
  createPaytrSession,
  createParamPayment,
  hasCardCredentials,
  parseCredentials,
} from '@/lib/payment-providers'

function originFrom(req: NextRequest) {
  const proto = req.headers.get('x-forwarded-proto') || 'https'
  const host = req.headers.get('host') || ''
  return `${proto}://${host}`
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const tenant = await getTenantContext()
    if (!tenant || tenant.type !== 'storefront') {
      return NextResponse.json({ error: 'Mağaza bulunamadı' }, { status: 404 })
    }
    const { orderId, installment } = await req.json()
    const order = await prisma.order.findFirst({
      where: { id: orderId, tenantId: tenant.id },
      include: { items: true, payments: true },
    })
    if (!order) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
    if (order.paymentStatus === 'PAID') {
      return NextResponse.json({ alreadyPaid: true, orderNumber: order.orderNumber })
    }

    const settings = await prisma.paymentSetting.findMany({
      where: { tenantId: tenant.id, isActive: true },
    })
    const preferred = String(order.paymentMethod || 'paytr')
    const setting =
      settings.find((row) => row.provider === preferred) ||
      settings.find((row) => ['paytr', 'iyzico', 'param'].includes(row.provider))
    if (!setting) {
      return NextResponse.json(
        { error: 'Kart ödemesi için sanal POS (iyzico, PayTR veya Param) tanımlayın. Kart verisi bu sunucuda tutulmaz.' },
        { status: 400 }
      )
    }
    const creds = parseCredentials(setting.credentials)
    if (!hasCardCredentials(setting.provider, creds)) {
      return NextResponse.json({ error: 'POS kimlik bilgileri eksik' }, { status: 400 })
    }

    const origin = originFrom(req)
    const okUrl = `${origin}/checkout/success?orderNumber=${encodeURIComponent(order.orderNumber)}`
    const failUrl = `${origin}/checkout/payment?orderId=${order.id}&orderNumber=${encodeURIComponent(order.orderNumber)}&failed=1`
    const callbackUrl = `${origin}/api/payments/${setting.provider}/callback`

    if (setting.provider === 'paytr') {
      const session = await createPaytrSession({
        credentials: {
          merchantId: String(creds.merchantId),
          merchantKey: String(creds.merchantKey),
          merchantSalt: String(creds.merchantSalt),
          sandbox: setting.isSandbox,
        },
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          total: order.total,
          customerEmail: order.customerEmail,
          customerName: order.customerName,
          customerPhone: order.customerPhone || '5550000000',
          address: order.shippingAddress.slice(0, 200),
        },
        basket: order.items.map((item) => ({
          name: item.productName,
          price: item.price,
          quantity: item.quantity,
        })),
        userIp: clientIp(req.headers),
        okUrl,
        failUrl,
      })
      return NextResponse.json({
        provider: 'paytr',
        iframeUrl: session.iframeUrl,
        orderNumber: order.orderNumber,
      })
    }

    if (setting.provider === 'iyzico') {
      const session = await createIyzicoCheckout({
        credentials: {
          apiKey: String(creds.apiKey),
          secretKey: String(creds.secretKey),
          sandbox: setting.isSandbox,
        },
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          total: order.total,
          customerEmail: order.customerEmail,
          customerName: order.customerName,
          customerPhone: order.customerPhone || '5550000000',
        },
        callbackUrl,
      })
      return NextResponse.json({
        provider: 'iyzico',
        paymentUrl: session.paymentUrl,
        token: session.token,
        orderNumber: order.orderNumber,
      })
    }

    const param = await createParamPayment({
      credentials: {
        clientCode: String(creds.clientCode),
        clientUsername: String(creds.clientUsername || creds.clientCode),
        clientPassword: String(creds.clientPassword),
        guid: String(creds.guid),
      },
      order: {
        orderNumber: order.orderNumber,
        total: order.total,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
      },
      okUrl,
      failUrl,
    })
    return NextResponse.json({
      provider: 'param',
      paymentUrl: param.paymentUrl,
      fields: { ...param.fields, taksit: String(installment || '1') },
      orderNumber: order.orderNumber,
    })
  } catch (error) {
    console.error('payment start', error)
    const message = error instanceof Error ? error.message : 'Ödeme başlatılamadı'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
