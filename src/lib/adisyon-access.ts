import { requireTenantPermission, permissionDeniedResponse } from '@/lib/permissions'

export async function requireAdisyon() {
  return requireTenantPermission('adisyon')
}

export { permissionDeniedResponse }
