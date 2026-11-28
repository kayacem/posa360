import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { parseCredentials } from '@/lib/payment-providers'
import { retrieveIyzicoCheckout } from '@/lib/payments/iyzico'
import { markOrderPaid, markOrderPaymentFailed } from '@/lib/payments/fulfill'

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(async () => {
    const json = await req.json().catch(() => ({}))
    return json as Record<string, string>
  })
  const token =
    form instanceof FormData ? String(form.get('token') || '') : String((form as { token?: string }).token || '')
  if (!token) return NextResponse.redirect(new URL('/', req.url))

  const settings = await prisma.paymentSetting.findMany({ where: { provider: 'iyzico', isActive: true } })
  for (const setting of settings) {
    const creds = parseCredentials(setting.credentials)
    const result = await retrieveIyzicoCheckout({
      credentials: {
        apiKey: String(creds.apiKey || ''),
        secretKey: String(creds.secretKey || ''),
        sandbox: setting.isSandbox,
      },
      token,
    })
    const orderNumber = result.conversationId
    if (!orderNumber) continue
    const origin = `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('host')}`
    if (result.status === 'success' && result.paymentStatus === 'SUCCESS') {
      await markOrderPaid({
        orderNumber,
        tenantId: setting.tenantId,
        provider: 'iyzico',
        transactionId: String(result.paymentId || token),
        raw: result,
      })
      return NextResponse.redirect(`${origin}/checkout/success?orderNumber=${encodeURIComponent(orderNumber)}`)
    }
    await markOrderPaymentFailed({ orderNumber, provider: 'iyzico', raw: result })
    const order = await prisma.order.findUnique({ where: { orderNumber } })
    return NextResponse.redirect(
      `${origin}/checkout/payment?orderId=${order?.id || ''}&orderNumber=${encodeURIComponent(orderNumber)}&failed=1`
    )
  }
  return new NextResponse('ignored', { status: 200 })
}
