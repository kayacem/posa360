import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAdisyon, permissionDeniedResponse } from '@/lib/adisyon-access'
import {
  adisyonRequest,
  ensureAdisyon,
  nestErrorMessage,
  postAdisyonCloseToBackoffice,
  tokenForTenant,
} from '@/lib/adisyon'

const STAFF_COOKIE = 'posa360_adisyon_staff'

async function handle(req: NextRequest, pathParts: string[]) {
  try {
    const ctx = await requireAdisyon()
    await ensureAdisyon(ctx.tenantId)
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      assertSameOrigin(req)
    }
    const search = req.nextUrl.search || ''
    const joined = `/${pathParts.join('/')}`
    const path = `${joined}${search}`
    const staff = req.cookies.get(STAFF_COOKIE)?.value
    const staffOk = joined.startsWith('/orders') || joined.startsWith('/tables')
    const token = staff && staffOk ? staff : await tokenForTenant(ctx.tenantId)
    const init: RequestInit = { method: req.method }
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'DELETE') {
      const text = await req.text()
      if (text) init.body = text
    }
    const result = await adisyonRequest(token, path, init)

    const closed =
      req.method === 'POST' &&
      (/^\/orders\/\d+\/(complete|close)$/.test(`/${pathParts.join('/')}`) ||
        (/^\/orders\/\d+\/payments$/.test(`/${pathParts.join('/')}`) &&
          /"closeOrder"\s*:\s*true/.test(typeof init.body === 'string' ? init.body : '')))

    if (result.ok && closed) {
      const orderId = Number(pathParts[1])
      if (orderId) {
        const adminToken = await tokenForTenant(ctx.tenantId)
        const orderRes = await adisyonRequest(adminToken, `/orders/${orderId}`)
        if (orderRes.ok && orderRes.body && typeof orderRes.body === 'object') {
          await postAdisyonCloseToBackoffice(ctx.tenantId, ctx.userId, orderRes.body as never)
        }
      }
    }

    if (!result.ok) {
      const message = nestErrorMessage(result.body)
      return NextResponse.json(
        typeof result.body === 'object' && result.body ? result.body : { message },
        { status: result.status }
      )
    }
    return NextResponse.json(result.body)
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}

type Ctx = { params: Promise<{ path: string[] }> }

export async function GET(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params
  return handle(req, path)
}
export async function POST(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params
  return handle(req, path)
}
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params
  return handle(req, path)
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params
  return handle(req, path)
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params
  return handle(req, path)
}
