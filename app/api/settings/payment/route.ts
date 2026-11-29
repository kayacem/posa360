import { NextRequest, NextResponse } from 'next/server'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { permissionDeniedResponse, requireTenantPermission } from '@/lib/permissions'

interface PaymentProvider {
  provider: string
  isActive: boolean
  apiKey?: string
  secretKey?: string
  merchantId?: string
  merchantKey?: string
  merchantSalt?: string
  isSandbox: boolean
}

export async function POST(req: NextRequest) {
  let ctx
  try {
    ctx = await requireTenantPermission('settings')
  } catch (error) {
    return permissionDeniedResponse(error)
  }
  try {
    const tenantContext = await getTenantContext()
    if (!tenantContext || tenantContext.id !== ctx.tenantId) {
      return NextResponse.json({ error: 'Tenant bulunamadı' }, { status: 404 })
    }

    const payload = await req.json()
    const settings: Array<PaymentProvider & { isEnabled?: boolean; isTestMode?: boolean; clientCode?: string; clientUsername?: string; clientPassword?: string; guid?: string }> =
      payload.settings || []

    for (const setting of settings) {
      const credentials = JSON.stringify({
        apiKey: setting.apiKey,
        secretKey: setting.secretKey,
        merchantId: setting.merchantId,
        merchantKey: setting.merchantKey,
        merchantSalt: setting.merchantSalt,
        clientCode: setting.clientCode,
        clientUsername: setting.clientUsername,
        clientPassword: setting.clientPassword,
        guid: setting.guid,
      })
      const isActive = Boolean(setting.isActive ?? setting.isEnabled)
      const isSandbox = Boolean(setting.isSandbox ?? setting.isTestMode ?? true)
      
      await prisma.paymentSetting.upsert({
        where: {
          tenantId_provider: {
            tenantId: tenantContext.id,
            provider: setting.provider,
          },
        },
        update: {
          isActive,
          isSandbox,
          credentials,
        },
        create: {
          tenantId: tenantContext.id,
          provider: setting.provider,
          isActive,
          isSandbox,
          credentials,
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Kaydetme başarısız' },
      { status: 500 }
    )
  }
}
