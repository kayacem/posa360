import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { StockSettingsForm } from '@/components/stock/StockSettingsForm'
import { StaffWarehouseForm } from '@/components/stock/StaffWarehouseForm'

export default async function StockSettingsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [setting, warehouses, staff, audits, connections] = await Promise.all([
    prisma.stockSetting.findUnique({ where: { tenantId: tenant.id } }),
    prisma.warehouse.findMany({ where: { tenantId: tenant.id } }),
    prisma.tenantUser.findMany({
      where: { tenantId: tenant.id },
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.auditLog.findMany({
      where: { tenantId: tenant.id, entity: { in: ['StockMovement', 'Warehouse', 'PurchaseOrder'] } },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
    prisma.marketplaceConnection.findMany({ where: { tenantId: tenant.id } }),
  ])
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Stok ayarları</h1>
      <StockSettingsForm
        setting={
          setting || {
            costingMethod: 'AVERAGE',
            allowNegative: false,
            deadStockDays: 90,
            notifyEmail: '',
            telegramChatId: '',
            whatsappTo: '',
          }
        }
        connections={connections.map((c) => ({ id: c.id, channel: c.channel, lastSyncAt: c.lastSyncAt?.toISOString() || null }))}
      />
      <section className="rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Personel depo yetkisi</h2>
        <p className="text-slate-500">Boş bırakılırsa tüm depolar. Maliyet alanı muhasebe yetkisi olmayan personelde gizlenir.</p>
        <StaffWarehouses staff={staff} warehouses={warehouses} />
      </section>
      <section className="rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Denetim kaydı</h2>
        <ul>
          {audits.map((a) => (
            <li key={a.id}>
              {a.createdAt.toISOString().slice(0, 16)} · {a.userId} · {a.action} · {a.entity} {a.entityId}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function StaffWarehouses({
  staff,
  warehouses,
}: {
  staff: Array<{ id: string; userId: string; warehouseIds: string[]; user: { name: string; email: string } }>
  warehouses: Array<{ id: string; name: string }>
}) {
  return (
    <ul className="mt-2 space-y-2">
      {staff.map((s) => (
        <li key={s.id}>
          {s.user.name} ({s.user.email}) — {s.warehouseIds.length ? s.warehouseIds.join(', ') : 'tüm depolar'}
          <StaffWarehouseForm userId={s.userId} warehouses={warehouses} current={s.warehouseIds} />
        </li>
      ))}
    </ul>
  )
}

