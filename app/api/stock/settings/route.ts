import { NextRequest, NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/csrf'
import { requireStock, permissionDeniedResponse } from '@/lib/stock-access'
import prisma from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req)
    const ctx = await requireStock('settings')
    const body = await req.json()
    await prisma.stockSetting.upsert({
      where: { tenantId: ctx.tenantId },
      update: {
        costingMethod: body.costingMethod || 'AVERAGE',
        allowNegative: Boolean(body.allowNegative),
        deadStockDays: Number(body.deadStockDays) || 90,
        notifyEmail: body.notifyEmail || '',
        telegramChatId: body.telegramChatId || '',
        whatsappTo: body.whatsappTo || '',
      },
      create: {
        tenantId: ctx.tenantId,
        costingMethod: body.costingMethod || 'AVERAGE',
        allowNegative: Boolean(body.allowNegative),
        deadStockDays: Number(body.deadStockDays) || 90,
        notifyEmail: body.notifyEmail || '',
        telegramChatId: body.telegramChatId || '',
        whatsappTo: body.whatsappTo || '',
      },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    return permissionDeniedResponse(error)
  }
}
