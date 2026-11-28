import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { IntegrationsForm } from '@/components/merchant/IntegrationsForm'

export default async function IntegrationsPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [analytics, notifications, invoices, markets, row] = await Promise.all([
    prisma.analyticsSetting.findUnique({ where: { tenantId: tenant.id } }),
    prisma.notificationSetting.findMany({ where: { tenantId: tenant.id } }),
    prisma.invoiceSetting.findMany({ where: { tenantId: tenant.id } }),
    prisma.marketplaceConnection.findMany({ where: { tenantId: tenant.id } }),
    prisma.tenant.findUnique({
      where: { id: tenant.id },
      select: {
        companyName: true,
        address: true,
        taxNumber: true,
        mersisNumber: true,
        contactEmail: true,
        contactPhone: true,
      },
    }),
  ])
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Entegrasyonlar</h1>
      <p className="mb-6 text-sm text-slate-500">
        Kargo, e-fatura, pazaryeri, SMS ve analitik. Kart verisi burada tutulmaz. Pazaryeri stok/sipariş senkronu aynı
        Product ve Order tabloları üzerinden channel kaydı ile genişler.
      </p>
      <IntegrationsForm
        seller={row}
        analytics={analytics}
        notifications={notifications}
        invoices={invoices}
        markets={markets}
      />
    </div>
  )
}
