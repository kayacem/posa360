import Link from 'next/link'
import { auth } from '@/lib/next-auth'
import { WORKSPACE_APPS, appById } from '@/lib/workspace-apps'

export default async function AppLauncher() {
  const session = await auth()
  const firstName = (session?.user?.name || 'yönetici').split(' ')[0]
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar'

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {hello}, {firstName}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">Bir uygulama seç. Üstteki menüden de geçebilirsin.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {WORKSPACE_APPS.map((app) => (
          <Link
            key={app.id}
            href={app.href}
            className="group rounded-[28px] border border-black/5 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-black/15 hover:shadow-md"
          >
            <p className="font-mono text-lg font-semibold tracking-tight">{app.host}</p>
            <p className="mt-1 text-sm font-medium text-neutral-800">{app.title}</p>
            <p className="mt-1 text-sm text-neutral-500">{app.hint}</p>
            {app.related.length > 0 && (
              <p className="mt-4 text-xs text-neutral-400">
                {app.related
                  .map((id) => appById(id)?.host)
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            <span className="mt-5 inline-flex text-sm font-medium text-neutral-900 group-hover:underline">
              Aç →
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
