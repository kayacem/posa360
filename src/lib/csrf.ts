import { NextRequest } from 'next/server'

export function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get('origin')
  const host = req.headers.get('host')
  if (!origin || !host) return
  let parsed: URL
  try {
    parsed = new URL(origin)
  } catch {
    throw new Error('CSRF')
  }
  if (parsed.host !== host) throw new Error('CSRF')
}
