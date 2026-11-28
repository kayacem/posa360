import { NextRequest } from 'next/server'
import { requireTenantPermission, permissionDeniedResponse } from '@/lib/permissions'
import prisma from '@/lib/db'

export async function requireAccounting(write = true) {
  let ctx
  try {
    ctx = await requireTenantPermission('accounting')
  } catch (err) {
    if (write) throw err
    ctx = await requireTenantPermission('audit')
  }
  const setting = await prisma.accSetting.findUnique({ where: { tenantId: ctx.tenantId } })
  return { ...ctx, setting, readOnly: ctx.permissions.includes('audit') && !ctx.permissions.includes('accounting') && ctx.role === 'TENANT_STAFF' }
}

export function assertNotReadOnly(ctx: { readOnly?: boolean; role: string }) {
  if (ctx.readOnly) throw new Error('FORBIDDEN')
}

export function clientIp(req: NextRequest) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || ''
}

export function assertIp(setting: { allowedIps?: string } | null, req: NextRequest) {
  const allow = setting?.allowedIps?.trim()
  if (!allow) return
  const ip = clientIp(req)
  const list = allow.split(/[,;\s]+/).filter(Boolean)
  if (ip && list.length && !list.includes(ip)) throw new Error('FORBIDDEN')
}

export { permissionDeniedResponse }
