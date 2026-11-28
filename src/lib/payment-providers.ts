import { createIyzicoCheckout, retrieveIyzicoCheckout } from '@/lib/payments/iyzico'
import { createPaytrSession, verifyPaytrCallback } from '@/lib/payments/paytr'
import { createParamPayment, verifyParamCallback } from '@/lib/payments/param'

export type CardCredentials = Record<string, string | boolean | undefined>

export function parseCredentials(raw: string): CardCredentials {
  try {
    return JSON.parse(raw || '{}')
  } catch {
    return {}
  }
}

export function hasCardCredentials(provider: string, creds: CardCredentials): boolean {
  if (provider === 'iyzico') return Boolean(creds.apiKey && creds.secretKey)
  if (provider === 'paytr') return Boolean(creds.merchantId && creds.merchantKey && creds.merchantSalt)
  if (provider === 'param') return Boolean(creds.clientCode && creds.clientPassword && creds.guid)
  return false
}

export { createIyzicoCheckout, retrieveIyzicoCheckout, createPaytrSession, verifyPaytrCallback, createParamPayment, verifyParamCallback }
