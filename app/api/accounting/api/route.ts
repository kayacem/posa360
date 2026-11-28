import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { trialBalance } from '@/lib/accounting'

export async function GET(req: NextRequest) {
  const key = req.headers.get('x-api-key')
  if (!key) return NextResponse.json({ error: 'API key gerekli' }, { status: 401 })
  const conn = await prisma.marketplaceConnection.findFirst({
    where: { credentials: { contains: key }, isActive: true },
  })
  if (!conn) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  const code = req.nextUrl.searchParams.get('account')
  const tb = await trialBalance(conn.tenantId)
  if (code) return NextResponse.json({ account: tb.find((r) => r.code === code) || null })
  return NextResponse.json({ trial: tb })
}

export async function POST(req: NextRequest) {
  const key = req.headers.get('x-api-key')
  if (!key) return NextResponse.json({ error: 'API key gerekli' }, { status: 401 })
  const conn = await prisma.marketplaceConnection.findFirst({
    where: { credentials: { contains: key }, isActive: true },
  })
  if (!conn) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  return NextResponse.json({ ok: true, tenantId: conn.tenantId, received: body?.event || 'webhook' })
}
