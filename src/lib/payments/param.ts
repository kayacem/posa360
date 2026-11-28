import crypto from 'crypto'

export function paramHash(clientCode: string, guid: string, orderNumber: string, amount: string, password: string) {
  const raw = clientCode + guid + orderNumber + amount + password
  return crypto.createHash('sha1').update(raw, 'utf8').digest('hex').toUpperCase()
}

export function verifyParamCallback(input: {
  clientCode: string
  guid: string
  orderNumber: string
  amount: string
  password: string
  hash: string
}) {
  return paramHash(input.clientCode, input.guid, input.orderNumber, input.amount, input.password) === input.hash.toUpperCase()
}

export async function createParamPayment(params: {
  credentials: { clientCode: string; clientUsername: string; clientPassword: string; guid: string }
  order: { orderNumber: string; total: number; customerEmail: string; customerName: string }
  okUrl: string
  failUrl: string
}) {
  const amount = params.order.total.toFixed(2)
  const hash = paramHash(
    params.credentials.clientCode,
    params.credentials.guid,
    params.order.orderNumber,
    amount,
    params.credentials.clientPassword
  )
  return {
    paymentUrl: 'https://pos.param.com.tr/tahsilat/default.aspx',
    fields: {
      CLIENT_CODE: params.credentials.clientCode,
      CLIENT_USERNAME: params.credentials.clientUsername,
      CLIENT_PASSWORD: params.credentials.clientPassword,
      GUID: params.credentials.guid,
      siparis_id: params.order.orderNumber,
      tutar: amount,
      islem_hash: hash,
      basarili_url: params.okUrl,
      hata_url: params.failUrl,
      taksit: '1',
    },
  }
}
