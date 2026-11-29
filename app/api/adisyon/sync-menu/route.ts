import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireAdisyon, permissionDeniedResponse } from '@/lib/adisyon-access'
import { ensureAdisyon, syncMenuFromCatalog } from '@/lib/adisyon'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireAdisyon()
    await ensureAdisyon(ctx.tenantId)
    const result = await syncMenuFromCatalog(ctx.tenantId)
    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
