import crypto from 'crypto'

export function generateTotpSecret(): string {
  return crypto.randomBytes(20).toString('hex')
}

function hotp(secretHex: string, counter: number): string {
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(counter))
  const hmac = crypto.createHmac('sha1', Buffer.from(secretHex, 'hex')).update(buf).digest()
  const offset = hmac[hmac.length - 1] & 0xf
  const code = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3]
  return String(code % 1_000_000).padStart(6, '0')
}

export function verifyTotp(secretHex: string, token: string, window = 1): boolean {
  const trimmed = String(token || '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(trimmed) || !secretHex) return false
  const t = Math.floor(Date.now() / 30_000)
  for (let i = -window; i <= window; i++) {
    if (hotp(secretHex, t + i) === trimmed) return true
  }
  return false
}

export function totpOtpauthUrl(email: string, secretHex: string): string {
  const base32 = Buffer.from(secretHex, 'hex').toString('base64').replace(/=+$/, '')
  return `otpauth://totp/POSA360:${encodeURIComponent(email)}?secret=${encodeURIComponent(base32)}&issuer=POSA360&period=30`
}
