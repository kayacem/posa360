import { redirect } from 'next/navigation'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'
import { AdminShell } from '@/components/merchant/AdminShell'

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

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-neutral-950">
      <AdminShell
        storeName={tenant?.name || 'Mağaza'}
        userName={session.user.name || 'Yönetici'}
        userEmail={session.user.email || ''}
      />
      <main className="mx-auto max-w-[1180px] px-4 py-6">
        {children}
      </main>
    </div>
  )
}
