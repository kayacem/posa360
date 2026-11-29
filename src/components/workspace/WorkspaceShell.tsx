'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { appFromPath, navItemActive } from '@/lib/workspace-apps'
import { ProductSwitcher } from './ProductSwitcher'
import { RelatedApps } from './RelatedApps'

export function WorkspaceShell({
  storeName,
  storeSlug,
  userName,
  userEmail,
  daysLabel,
  subscription,
  children,
}: {
  storeName: string
  storeSlug: string
  userName: string
  userEmail: string
  daysLabel: string
  /** From lib/subscription: usable=false locks every product except Ayarlar (payment). */
  subscription?: { state: string; usable: boolean; daysLeft: number; label: string }
  children: React.ReactNode
}) {
  const path = usePathname()
  const app = appFromPath(path)
  const initial = (userName || storeName || 'P').slice(0, 1).toUpperCase()
  const launcher = !app
  const onSettings = path === '/admin/settings' || path.startsWith('/admin/settings/')
  const locked = Boolean(subscription && !subscription.usable && !onSettings)
  const warn =
    subscription &&
    subscription.usable &&
    (subscription.state === 'grace' || (subscription.state === 'trial' && subscription.daysLeft <= 3))

  useEffect(() => {
    document.title = app ? `${app.host} · ${storeName}` : `${storeName} · POSA360`
  }, [app, storeName])

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-neutral-950">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-black/5 bg-white/90 px-4 py-3 backdrop-blur">
        <Link href="/admin" className="min-w-0 shrink-0">
          <p className="truncate text-sm font-semibold tracking-tight">{storeName}</p>
          <p className="truncate text-[11px] text-neutral-400">{storeSlug}.posa360.com</p>
        </Link>
        <ProductSwitcher />
        <p className="hidden text-xs text-neutral-400 lg:block">{daysLabel}</p>
        <div className="ml-auto flex items-center gap-3">
          <Link href="/admin/settings" className="hidden text-xs font-medium text-neutral-500 hover:text-neutral-900 sm:inline">
            Ayarlar
          </Link>
          <div className="hidden text-right sm:block">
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
        </div>
      </header>

      {warn && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          {subscription?.state === 'trial'
            ? `Ücretsiz denemenin bitmesine ${subscription.daysLeft} gün kaldı. Kesinti olmaması için paketini başlat.`
            : 'Ödeme günü geçti. Birkaç gün içinde ödeme yapılmazsa tüm ürünler kilitlenir.'}{' '}
          <Link href="/admin/settings" className="font-semibold underline">
            Ödeme yap
          </Link>
        </div>
      )}

      {app && app.nav.length > 1 && (
        <nav className="flex gap-1 overflow-x-auto border-b border-black/5 bg-white px-3 py-2 lg:hidden">
          {app.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-full px-3 py-1 text-sm ${
                navItemActive(item.href, path, app.href) ? 'bg-neutral-950 text-white' : 'text-neutral-600'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}

      <div className={launcher ? '' : 'lg:grid lg:grid-cols-[220px_1fr]'}>
        {app && (
          <aside className="hidden border-r border-black/5 bg-white lg:block">
            <div className="sticky top-[61px] h-[calc(100vh-61px)] overflow-y-auto px-2 py-4">
              <p className="px-3 font-mono text-sm font-semibold">{app.host}</p>
              <p className="px-3 text-xs text-neutral-400">{app.title}</p>
              <nav className="mt-3 space-y-0.5">
                {app.nav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`block rounded-xl px-3 py-2 text-sm ${
                      navItemActive(item.href, path, app.href)
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <RelatedApps ids={app.related} />
            </div>
          </aside>
        )}
        <main className="min-w-0 px-4 py-6">
          {locked ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-black/5 bg-white p-6 text-center">
              <h1 className="text-xl font-semibold">{subscription?.label}</h1>
              <p className="mt-2 text-sm text-neutral-600">
                Tek paketle açılan tüm POSA360 ürünleri ödeme yapılana kadar kilitli. Verileriniz silinmez,
                mağaza vitrininiz açık kalır.
              </p>
              <Link
                href="/admin/settings"
                className="mt-5 inline-flex rounded-xl bg-neutral-950 px-4 py-2 text-sm font-semibold text-white"
              >
                Paketi başlat
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}
