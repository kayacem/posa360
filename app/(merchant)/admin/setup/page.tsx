import { getTenantContext } from '@/lib/tenant'
import { WORKSPACE_APPS } from '@/lib/workspace-apps'
import { SetupForm } from '@/components/workspace/SetupForm'

export default async function SetupPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">Kurulum</h1>
      <p className="mt-2 text-sm text-neutral-500">
        Adresin hazır: {tenant.slug}.posa360.com. Soldaki uygulamalar bu hesaba bağlı.
      </p>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        {WORKSPACE_APPS.map((app) => (
          <li key={app.id} className="rounded-xl border border-black/5 bg-white px-3 py-2 text-sm">
            <span className="font-medium">{app.title}</span>
            <span className="block text-neutral-500">{app.hint}</span>
          </li>
        ))}
      </ul>
      <SetupForm name={tenant.name} primaryColor={tenant.settings.primaryColor} />
    </div>
  )
}
