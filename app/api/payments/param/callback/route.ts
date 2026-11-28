import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { parseCredentials, verifyParamCallback } from '@/lib/payment-providers'
import { markOrderPaid, markOrderPaymentFailed } from '@/lib/payments/fulfill'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const orderNumber = String(form.get('siparis_id') || form.get('TURKPOS_RETVAL_Siparis_ID') || '')
  const amount = String(form.get('tutar') || form.get('TURKPOS_RETVAL_Islem_Tutar') || '')
  const hash = String(form.get('islem_hash') || form.get('TURKPOS_RETVAL_Hash') || '')
  const result = String(form.get('TURKPOS_RETVAL_Sonuc') || form.get('sonuc') || '')
  const origin = `${req.headers.get('x-forwarded-proto') || 'https'}://${req.headers.get('host')}`

  const order = await prisma.order.findUnique({ where: { orderNumber } })
  if (!order) return NextResponse.redirect(`${origin}/checkout/payment?failed=1`)

  const setting = await prisma.paymentSetting.findFirst({
    where: { tenantId: order.tenantId, provider: 'param' },
  })
  const creds = parseCredentials(setting?.credentials || '{}')
  const valid = verifyParamCallback({
    clientCode: String(creds.clientCode || ''),
    guid: String(creds.guid || ''),
    orderNumber,
    amount,
    password: String(creds.clientPassword || ''),
    hash,
  })
  const payload = Object.fromEntries(form.entries())
  if (valid && (result === '1' || result === 'Success' || form.get('sonuc') === '1')) {
    await markOrderPaid({
      orderNumber,
      provider: 'param',
      transactionId: String(form.get('islem_id') || orderNumber),
      raw: payload,
    })
    return NextResponse.redirect(`${origin}/checkout/success?orderNumber=${encodeURIComponent(orderNumber)}`)
  }
  await markOrderPaymentFailed({ orderNumber, provider: 'param', raw: payload })
  return NextResponse.redirect(
    `${origin}/checkout/payment?orderId=${order.id}&orderNumber=${encodeURIComponent(orderNumber)}&failed=1`
  )
}
