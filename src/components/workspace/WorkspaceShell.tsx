'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { WORKSPACE_APPS } from '@/lib/workspace-apps'

export function WorkspaceShell({
  storeName,
  storeSlug,
  userName,
  userEmail,
  daysLabel,
  children,
}: {
  storeName: string
  storeSlug: string
  userName: string
  userEmail: string
  daysLabel: string
  children: React.ReactNode
}) {
  const path = usePathname()
  const initial = (userName || storeName || 'P').slice(0, 1).toUpperCase()

  function active(href: string) {
    if (href === '/admin') {
      return (
        path === '/admin' ||
        path.startsWith('/admin/orders') ||
        path.startsWith('/admin/products') ||
        path.startsWith('/admin/customers') ||
        path.startsWith('/admin/modules') ||
        path.startsWith('/admin/payments') ||
        path.startsWith('/admin/reports') ||
        path.startsWith('/admin/coupons') ||
        path.startsWith('/admin/returns') ||
        path.startsWith('/admin/categories') ||
        path.startsWith('/admin/m/')
      )
    }
    if (href === '/admin/stock') return path.startsWith('/admin/stock') || path.startsWith('/admin/prices')
    return path === href || path.startsWith(`${href}/`)
  }

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-neutral-950 lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-black/5 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <Link href="/admin" className="block">
            <p className="text-lg font-semibold tracking-tight">{storeName}</p>
            <p className="text-xs text-neutral-500">{storeSlug}.posa360.com</p>
          </Link>
          <p className="mt-2 text-xs text-neutral-400">{daysLabel}</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-2 lg:pb-0">
          {WORKSPACE_APPS.map((app) => (
            <Link
              key={app.id}
              href={app.href}
              className={`block shrink-0 rounded-xl px-3 py-2 text-sm ${
                active(app.href) ? 'bg-neutral-950 text-white' : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              {app.title}
            </Link>
          ))}
          <Link
            href="/admin/settings"
            className={`block shrink-0 rounded-xl px-3 py-2 text-sm ${
              path.startsWith('/admin/settings') ? 'bg-neutral-950 text-white' : 'text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            Ayarlar
          </Link>
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-end gap-3 border-b border-black/5 px-4 py-3">
          <div className="text-right">
            <div className="text-sm font-medium leading-tight">{userName}</div>
            <div className="max-w-[220px] truncate text-xs text-neutral-500">{userEmail}</div>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-neutral-900 text-sm font-semibold text-white">
            {initial}
          </span>
          <form action="/api/auth/signout" method="POST">
            <button type="submit" className="text-xs font-medium text-neutral-500 hover:text-neutral-900">
              Çıkış
            </button>
          </form>
        </header>
        <main className="px-4 py-6">{children}</main>
      </div>
    </div>
  )
}
