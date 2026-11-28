import { requireTenantPermission, permissionDeniedResponse, type StaffPermission } from '@/lib/permissions'
import prisma from '@/lib/db'

export async function requireStock(permission: StaffPermission = 'warehouse') {
  const ctx = await requireTenantPermission(permission)
  const membership = await prisma.tenantUser.findUnique({
    where: { tenantId_userId: { tenantId: ctx.tenantId, userId: ctx.userId } },
  })
  const warehouseIds = membership?.warehouseIds?.filter(Boolean) || []
  const hideCost = ctx.role === 'TENANT_STAFF' && !ctx.permissions.includes('accounting')
  return { ...ctx, warehouseIds, hideCost, canSeeCost: !hideCost }
}

export function warehouseWhere(ids: string[]) {
  return ids.length ? { warehouseId: { in: ids } } : {}
}

export { permissionDeniedResponse }
