import Link from 'next/link'
import { type WorkspaceAppId, appById } from '@/lib/workspace-apps'

export function RelatedApps({ ids }: { ids: WorkspaceAppId[] }) {
  const apps = ids.map((id) => appById(id)).filter(Boolean)
  if (apps.length === 0) return null
  return (
    <div className="mt-4 border-t border-black/5 pt-4">
      <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Bağlı</p>
      <div className="mt-1 space-y-0.5">
        {apps.map((app) =>
          app ? (
            <Link
              key={app.id}
              href={app.href}
              className="block rounded-xl px-3 py-1.5 text-sm text-neutral-600 hover:bg-neutral-100"
            >
              <span className="font-mono text-[12px] font-semibold">{app.host}</span>
              <span className="ml-2 text-xs text-neutral-400">{app.title}</span>
            </Link>
          ) : null
        )}
      </div>
    </div>
  )
}
