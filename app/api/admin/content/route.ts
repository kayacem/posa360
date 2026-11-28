import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { requireTenantPermission, permissionDeniedResponse } from '@/lib/permissions'
import { assertSameOrigin } from '@/lib/csrf'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    await requireTenantPermission('settings')
    const tenant = await getTenantContext()
    if (!tenant) return NextResponse.json({ error: 'Mağaza yok' }, { status: 404 })
    const body = await req.json()
    if (body.id) {
      const block = await prisma.contentBlock.update({
        where: { id: body.id },
        data: {
          kind: body.kind,
          title: body.title,
          body: body.body || '',
          imageUrl: body.imageUrl || null,
          href: body.href || null,
          sortOrder: Number(body.sortOrder) || 0,
          isActive: body.isActive !== false,
        },
      })
      return NextResponse.json({ success: true, block })
    }
    const block = await prisma.contentBlock.create({
      data: {
        tenantId: tenant.id,
        kind: body.kind || 'banner',
        title: body.title,
        body: body.body || '',
        imageUrl: body.imageUrl || null,
        href: body.href || null,
        sortOrder: Number(body.sortOrder) || 0,
        isActive: true,
      },
    })
    return NextResponse.json({ success: true, block })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertSameOrigin(req)
    await requireTenantPermission('settings')
    const { id } = await req.json()
    await prisma.contentBlock.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
