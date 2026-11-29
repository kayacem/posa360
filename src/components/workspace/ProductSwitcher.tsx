'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { WORKSPACE_APPS, appFromPath } from '@/lib/workspace-apps'

export function ProductSwitcher() {
  const path = usePathname()
  const current = appFromPath(path)

  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1.5 text-sm font-semibold shadow-sm marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="font-mono text-[13px] tracking-tight">{current ? current.host : 'posa'}</span>
        <span className="text-neutral-400">▾</span>
      </summary>
      <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-[280px] overflow-hidden rounded-2xl border border-black/10 bg-white py-1 shadow-xl">
        <Link href="/admin" className="block px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-50">
          Tüm uygulamalar
        </Link>
        {WORKSPACE_APPS.map((app) => (
          <Link
            key={app.id}
            href={app.href}
            onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}
            className={`block px-3 py-2 hover:bg-neutral-50 ${
              current?.id === app.id ? 'bg-neutral-950 text-white hover:bg-neutral-900' : ''
            }`}
          >
            <span className="block font-mono text-[13px] font-semibold">{app.host}</span>
            <span className={`block text-xs ${current?.id === app.id ? 'text-white/70' : 'text-neutral-500'}`}>
              {app.title} · {app.hint}
            </span>
          </Link>
        ))}
      </div>
    </details>
  )
}
