import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { daysRemaining } from '@/lib/billing'
import { BrandingEditor } from '@/components/merchant/BrandingEditor'
import { PasswordForm, PlanSwitch, ProfileForm } from '@/components/workspace/AccountForms'
import { TwoFactorForm } from '@/components/merchant/TwoFactorForm'
import Link from 'next/link'

export default async function SettingsPage() {
  const tenantContext = await getTenantContext()
  if (!tenantContext) return <div>Tenant bulunamadı</div>
  const session = await auth()

  const [tenant, plans, adminUser] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: tenantContext.id },
      select: {
        plan: true,
        status: true,
        trialEndsAt: true,
        nextPaymentDue: true,
        billingInterval: true,
        contactPhone: true,
        contactPerson: true,
        contactEmail: true,
        customDomain: true,
      },
    }),
    prisma.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    session?.user?.id
      ? prisma.user.findUnique({ where: { id: session.user.id }, select: { twoFactorEnabled: true } })
      : Promise.resolve(null),
  ])
  const billing = daysRemaining({
    trialEndsAt: tenant?.trialEndsAt ?? null,
    nextPaymentDue: tenant?.nextPaymentDue ?? null,
    status: tenant?.status ?? 'ACTIVE',
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Ayarlar</h1>
        <p className="mt-1 text-sm text-neutral-500">{tenantContext.slug}.posa360.com</p>
      </div>

      <section className="rounded-2xl border border-black/5 bg-white p-5">
        <h2 className="font-semibold">Abonelik</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Paket: <strong>{tenant?.plan}</strong> · {billing.label}
          {tenant?.billingInterval === 'yearly' ? ' · yıllık' : ' · aylık'}
        </p>
        <div className="mt-5">
          <PlanSwitch
            current={tenant?.plan || 'baslangic'}
            plans={plans.map((plan) => ({
              slug: plan.slug,
              name: plan.name,
              monthlyPrice: plan.monthlyPrice,
              yearlyPrice: plan.yearlyPrice,
              description: plan.description,
            }))}
          />
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-black/5 bg-white p-5">
          <h2 className="mb-4 font-semibold">Kullanıcı bilgileri</h2>
          <ProfileForm
            name={session?.user?.name || tenant?.contactPerson || ''}
            email={session?.user?.email || tenant?.contactEmail || ''}
            phone={tenant?.contactPhone || ''}
          />
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-5">
          <h2 className="mb-4 font-semibold">Şifre</h2>
          <PasswordForm />
          <div className="mt-6">
            <TwoFactorForm enabled={Boolean(adminUser?.twoFactorEnabled)} />
          </div>
        </div>
      </section>

      <BrandingEditor
        initial={{
          name: tenantContext.name,
          primaryColor: tenantContext.settings.primaryColor || '#000000',
          secondaryColor: tenantContext.settings.secondaryColor || '#ffffff',
          logoUrl: tenantContext.settings.logoUrl || '',
          bannerUrl: tenantContext.settings.bannerUrl || '',
        }}
      />

      <section className="rounded-2xl border border-black/5 bg-white p-5">
        <h2 className="font-semibold">Mağaza</h2>
        <p className="mt-2 text-sm">Adres: {tenantContext.slug}.posa360.com</p>
        {tenant?.customDomain && <p className="text-sm">Özel alan adı: {tenant.customDomain}</p>}
        <div className="mt-3 flex gap-4 text-sm">
          <Link className="underline" href="/admin/settings/payment">Ödeme (iyzico / PayTR / Param)</Link>
          <Link className="underline" href="/admin/settings/shipping">Kargo</Link>
          <Link className="underline" href="/admin/integrations">Entegrasyonlar</Link>
          <Link className="underline" href="/admin/content">İçerik / banner</Link>
          <Link className="underline" href="/admin/setup">Kurulum</Link>
        </div>
      </section>
    </div>
  )
}
