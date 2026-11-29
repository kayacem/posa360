import Link from 'next/link'
import { type WorkspaceAppId, appById } from '@/lib/workspace-apps'

export function LinkedNote({
  text,
  to,
}: {
  text: string
  to: WorkspaceAppId[]
}) {
  const apps = to.map((id) => appById(id)).filter(Boolean)
  return (
    <div className="mb-5 rounded-2xl border border-black/5 bg-white px-4 py-3 text-sm text-neutral-600">
      {text}{' '}
      {apps.map((app, i) =>
        app ? (
          <span key={app.id}>
            {i > 0 && ' · '}
            <Link href={app.href} className="font-mono font-semibold text-neutral-950 underline">
              {app.host}
            </Link>
          </span>
        ) : null
      )}
    </div>
  )
}
