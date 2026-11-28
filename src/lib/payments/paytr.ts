import crypto from 'crypto'

export function paytrToken(input: {
  merchantId: string
  merchantKey: string
  merchantSalt: string
  userIp: string
  merchantOid: string
  email: string
  paymentAmount: string
  userBasket: string
  noInstallment: string
  maxInstallment: string
  currency: string
  testMode: string
}) {
  const hashStr =
    input.merchantId +
    input.userIp +
    input.merchantOid +
    input.email +
    input.paymentAmount +
    input.userBasket +
    input.noInstallment +
    input.maxInstallment +
    input.currency +
    input.testMode +
    input.merchantSalt
  return crypto.createHmac('sha256', input.merchantKey).update(hashStr).digest('base64')
}

export function verifyPaytrCallback(input: {
  merchantKey: string
  merchantSalt: string
  merchantOid: string
  status: string
  totalAmount: string
  hash: string
}) {
  const expected = crypto
    .createHmac('sha256', input.merchantKey)
    .update(input.merchantOid + input.merchantSalt + input.status + input.totalAmount)
    .digest('base64')
  return expected === input.hash
}

export async function createPaytrSession(params: {
  credentials: { merchantId: string; merchantKey: string; merchantSalt: string; sandbox?: boolean }
  order: {
    id: string
    orderNumber: string
    total: number
    customerEmail: string
    customerName: string
    customerPhone: string
    address: string
  }
  basket: Array<{ name: string; price: number; quantity: number }>
  userIp: string
  okUrl: string
  failUrl: string
}) {
  const { credentials, order, basket, userIp, okUrl, failUrl } = params
  const paymentAmount = Math.round(order.total * 100).toString()
  const userBasket = Buffer.from(JSON.stringify(basket.map((item) => [item.name, item.price.toFixed(2), item.quantity]))).toString('base64')
  const testMode = credentials.sandbox ? '1' : '0'
  const token = paytrToken({
    merchantId: credentials.merchantId,
    merchantKey: credentials.merchantKey,
    merchantSalt: credentials.merchantSalt,
    userIp,
    merchantOid: order.orderNumber,
    email: order.customerEmail,
    paymentAmount,
    userBasket,
    noInstallment: '0',
    maxInstallment: '12',
    currency: 'TL',
    testMode,
  })
  const body = new URLSearchParams({
    merchant_id: credentials.merchantId,
    user_ip: userIp,
    merchant_oid: order.orderNumber,
    email: order.customerEmail,
    payment_amount: paymentAmount,
    paytr_token: token,
    user_basket: userBasket,
    debug_on: credentials.sandbox ? '1' : '0',
    no_installment: '0',
    max_installment: '12',
    user_name: order.customerName,
    user_address: order.address,
    user_phone: order.customerPhone,
    merchant_ok_url: okUrl,
    merchant_fail_url: failUrl,
    timeout_limit: '30',
    currency: 'TL',
    test_mode: testMode,
    lang: 'tr',
  })
  const res = await fetch('https://www.paytr.com/odeme/api/get-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const json = (await res.json()) as { status?: string; token?: string; reason?: string }
  if (json.status !== 'success' || !json.token) {
    throw new Error(json.reason || 'PayTR oturumu açılamadı')
  }
  return { iframeUrl: `https://www.paytr.com/odeme/guvenli/${json.token}`, token: json.token }
}
