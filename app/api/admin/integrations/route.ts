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
    const kind = String(body.kind || '')

    if (kind === 'analytics') {
      await prisma.analyticsSetting.upsert({
        where: { tenantId: tenant.id },
        update: {
          ga4Id: body.ga4Id || null,
          metaPixelId: body.metaPixelId || null,
          merchantFeed: Boolean(body.merchantFeed),
        },
        create: {
          tenantId: tenant.id,
          ga4Id: body.ga4Id || null,
          metaPixelId: body.metaPixelId || null,
          merchantFeed: Boolean(body.merchantFeed),
        },
      })
    } else if (kind === 'notification') {
      await prisma.notificationSetting.upsert({
        where: { tenantId_provider: { tenantId: tenant.id, provider: body.provider } },
        update: { isActive: Boolean(body.isActive), credentials: JSON.stringify(body.credentials || {}) },
        create: {
          tenantId: tenant.id,
          provider: body.provider,
          isActive: Boolean(body.isActive),
          credentials: JSON.stringify(body.credentials || {}),
        },
      })
    } else if (kind === 'invoice') {
      await prisma.invoiceSetting.upsert({
        where: { tenantId_provider: { tenantId: tenant.id, provider: body.provider } },
        update: { isActive: Boolean(body.isActive), credentials: JSON.stringify(body.credentials || {}) },
        create: {
          tenantId: tenant.id,
          provider: body.provider,
          isActive: Boolean(body.isActive),
          credentials: JSON.stringify(body.credentials || {}),
        },
      })
    } else if (kind === 'marketplace') {
      await prisma.marketplaceConnection.upsert({
        where: { tenantId_channel: { tenantId: tenant.id, channel: body.channel } },
        update: { isActive: Boolean(body.isActive), credentials: JSON.stringify(body.credentials || {}) },
        create: {
          tenantId: tenant.id,
          channel: body.channel,
          isActive: Boolean(body.isActive),
          credentials: JSON.stringify(body.credentials || {}),
        },
      })
    } else if (kind === 'seller') {
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          companyName: body.companyName || null,
          address: body.address || null,
          taxNumber: body.taxNumber || null,
          mersisNumber: body.mersisNumber || null,
          contactEmail: body.contactEmail || null,
          contactPhone: body.contactPhone || null,
        },
      })
    } else {
      return NextResponse.json({ error: 'Bilinmeyen tür' }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
