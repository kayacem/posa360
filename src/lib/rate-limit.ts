const buckets = new Map<string, { count: number; reset: number }>()

export function rateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now()
  const row = buckets.get(key)
  if (!row || row.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs })
    return true
  }
  if (row.count >= limit) return false
  row.count += 1
  return true
}

export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || '0.0.0.0'
}
