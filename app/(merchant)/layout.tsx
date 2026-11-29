import { redirect } from 'next/navigation'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { subscriptionOf } from '@/lib/subscription'
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell'

export default async function MerchantLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session || !['TENANT_OWNER', 'TENANT_ADMIN', 'TENANT_STAFF'].includes(session.user.role)) {
    redirect('/login')
  }

  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') {
    return <div className="p-8">Mağaza bulunamadı</div>
  }

  const row = await prisma.tenant.findUnique({
    where: { id: tenant.id },
    select: { trialEndsAt: true, nextPaymentDue: true, status: true },
  })
  const sub = subscriptionOf({
    trialEndsAt: row?.trialEndsAt ?? null,
    nextPaymentDue: row?.nextPaymentDue ?? null,
    status: row?.status ?? 'ACTIVE',
  })

  return (
    <WorkspaceShell
      storeName={tenant.name}
      storeSlug={tenant.slug}
      userName={session.user.name || 'Yönetici'}
      userEmail={session.user.email || ''}
      daysLabel={sub.label}
      subscription={{ state: sub.state, usable: sub.usable, daysLeft: sub.daysLeft, label: sub.label }}
    >
      {children}
    </WorkspaceShell>
  )
}
