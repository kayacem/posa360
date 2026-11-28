import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { verifyPaytrCallback } from '@/lib/payments/paytr'
import { parseCredentials } from '@/lib/payment-providers'
import { markOrderPaid, markOrderPaymentFailed } from '@/lib/payments/fulfill'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const merchantOid = String(form.get('merchant_oid') || '')
  const status = String(form.get('status') || '')
  const totalAmount = String(form.get('total_amount') || '')
  const hash = String(form.get('hash') || '')

  const order = await prisma.order.findUnique({ where: { orderNumber: merchantOid } })
  if (!order) return new NextResponse('OK', { status: 200 })

  const setting = await prisma.paymentSetting.findFirst({
    where: { tenantId: order.tenantId, provider: 'paytr' },
  })
  if (!setting) return new NextResponse('OK', { status: 200 })
  const creds = parseCredentials(setting.credentials)
  const valid = verifyPaytrCallback({
    merchantKey: String(creds.merchantKey || ''),
    merchantSalt: String(creds.merchantSalt || ''),
    merchantOid,
    status,
    totalAmount,
    hash,
  })
  if (!valid) {
    console.error('PayTR hash mismatch', merchantOid)
    return new NextResponse('OK', { status: 200 })
  }

  const payload = Object.fromEntries(form.entries())
  if (status === 'success') {
    await markOrderPaid({
      orderNumber: merchantOid,
      provider: 'paytr',
      transactionId: String(form.get('payment_type') || merchantOid),
      raw: payload,
    })
  } else {
    await markOrderPaymentFailed({ orderNumber: merchantOid, provider: 'paytr', raw: payload })
  }
  return new NextResponse('OK', { status: 200 })
}
