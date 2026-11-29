import { NextResponse } from 'next/server'

export async function GET() {
  const googleClientId = (
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_CLIENT_ID ||
    process.env.AUTH_GOOGLE_ID ||
    ''
  ).trim()
  return NextResponse.json({
    google: Boolean(
      googleClientId || (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
    ),
    googleClientId,
  })
}
