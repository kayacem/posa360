import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { requireAdisyon, permissionDeniedResponse } from '@/lib/adisyon-access'
import { ensureAdisyon } from '@/lib/adisyon'

export async function GET() {
  try {
    const ctx = await requireAdisyon()
    const info = await ensureAdisyon(ctx.tenantId)
    const tenant = await prisma.tenant.findUnique({ where: { id: ctx.tenantId } })
    return NextResponse.json({
      slug: info.adisyonSlug,
      publicUrl: info.publicUrl,
      qrMenuUrl: info.qrMenuUrl,
      adminPin: info.adminPin,
      adminPhone: info.adminPhone,
      branchId: info.adisyonBranchId,
      name: tenant?.name || '',
    })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
