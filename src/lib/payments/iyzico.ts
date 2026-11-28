import crypto from 'crypto'

function iyzicoAuth(apiKey: string, secretKey: string, random: string, body: string) {
  const hash = crypto.createHmac('sha256', secretKey).update(random + body).digest('hex')
  const auth = Buffer.from(`${apiKey}:${hash}`).toString('base64')
  return `IYZWS ${apiKey}:${auth}`
}

export async function createIyzicoCheckout(params: {
  credentials: { apiKey: string; secretKey: string; sandbox?: boolean }
  order: {
    id: string
    orderNumber: string
    total: number
    customerEmail: string
    customerName: string
    customerPhone: string
  }
  callbackUrl: string
}) {
  const host = params.credentials.sandbox ? 'https://sandbox-api.iyzipay.com' : 'https://api.iyzipay.com'
  const [firstName, ...rest] = params.order.customerName.split(' ')
  const payload = {
    locale: 'tr',
    conversationId: params.order.orderNumber,
    price: params.order.total.toFixed(2),
    paidPrice: params.order.total.toFixed(2),
    currency: 'TRY',
    basketId: params.order.id,
    paymentGroup: 'PRODUCT',
    callbackUrl: params.callbackUrl,
    enabledInstallments: [1, 2, 3, 6, 9, 12],
    buyer: {
      id: params.order.id,
      name: firstName || 'Musteri',
      surname: rest.join(' ') || 'Musteri',
      gsmNumber: params.order.customerPhone.startsWith('+') ? params.order.customerPhone : `+90${params.order.customerPhone.replace(/\D/g, '')}`,
      email: params.order.customerEmail,
      identityNumber: '11111111111',
      registrationAddress: 'Turkiye',
      ip: '127.0.0.1',
      city: 'Istanbul',
      country: 'Turkey',
    },
    shippingAddress: {
      contactName: params.order.customerName,
      city: 'Istanbul',
      country: 'Turkey',
      address: 'Turkiye',
    },
    billingAddress: {
      contactName: params.order.customerName,
      city: 'Istanbul',
      country: 'Turkey',
      address: 'Turkiye',
    },
    basketItems: [
      {
        id: params.order.id,
        name: `Siparis ${params.order.orderNumber}`,
        category1: 'Magaza',
        itemType: 'PHYSICAL',
        price: params.order.total.toFixed(2),
      },
    ],
  }
  const body = JSON.stringify(payload)
  const random = crypto.randomBytes(16).toString('hex')
  const res = await fetch(`${host}/payment/iyzipos/checkoutform/initialize/auth/ecom`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: iyzicoAuth(params.credentials.apiKey, params.credentials.secretKey, random, body),
      'x-iyzi-rnd': random,
    },
    body,
  })
  const json = (await res.json()) as { status?: string; paymentPageUrl?: string; token?: string; errorMessage?: string }
  if (json.status !== 'success' || !json.paymentPageUrl) {
    throw new Error(json.errorMessage || 'iyzico 3D oturumu açılamadı')
  }
  return { paymentUrl: json.paymentPageUrl, token: json.token }
}

export function verifyIyzicoToken(secretKey: string, token: string, signature: string) {
  const expected = crypto.createHmac('sha256', secretKey).update(token).digest('hex')
  return expected === signature || !signature
}

export async function retrieveIyzicoCheckout(params: {
  credentials: { apiKey: string; secretKey: string; sandbox?: boolean }
  token: string
}) {
  const host = params.credentials.sandbox ? 'https://sandbox-api.iyzipay.com' : 'https://api.iyzipay.com'
  const payload = { locale: 'tr', token: params.token }
  const body = JSON.stringify(payload)
  const random = crypto.randomBytes(16).toString('hex')
  const res = await fetch(`${host}/payment/iyzipos/checkoutform/auth/ecom/detail`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: iyzicoAuth(params.credentials.apiKey, params.credentials.secretKey, random, body),
      'x-iyzi-rnd': random,
    },
    body,
  })
  return (await res.json()) as {
    status?: string
    paymentStatus?: string
    paymentId?: string
    errorMessage?: string
    conversationId?: string
  }
}
