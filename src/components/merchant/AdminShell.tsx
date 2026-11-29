'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { href: '/admin/eticaret', label: 'Genel bakış' },
  { href: '/admin/orders', label: 'Siparişler' },
  { href: '/admin/products', label: 'Ürünler' },
  { href: '/admin/customers', label: 'Müşteriler' },
  { href: '/admin/reports', label: 'Raporlar' },
  { href: '/admin/modules', label: 'Yönet' },
]

export function AdminShell({
  storeName,
  userName,
  userEmail,
}: {
  storeName: string
  userName: string
  userEmail: string
}) {
  const path = usePathname()
  const initial = (userName || storeName || 'P').slice(0, 1).toUpperCase()

  return (
    <header className="sticky top-0 z-20 border-b border-black/5 bg-[#f3f4f6]/90 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1180px] items-center gap-4 px-4">
        <Link href="/admin" className="shrink-0 text-lg font-semibold tracking-tight">
          {storeName}
        </Link>
        <nav className="mx-auto hidden items-center gap-1 rounded-full border border-black/5 bg-white p-1 shadow-sm md:flex">
          {NAV.map((item) => {
            const active = item.href === '/admin' ? path === '/admin' : path.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-sm ${active ? 'bg-neutral-950 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="text-sm font-medium leading-tight">{userName}</div>
            <div className="max-w-[180px] truncate text-xs text-neutral-500">{userEmail}</div>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-neutral-900 text-sm font-semibold text-white">
            {initial}
          </span>
          <form action="/api/auth/signout" method="POST">
            <button type="submit" className="text-xs font-medium text-neutral-500 hover:text-neutral-900">
              Çıkış
            </button>
          </form>
        </div>
      </div>
      <nav className="flex gap-2 overflow-x-auto px-4 pb-3 md:hidden">
        {NAV.map((item) => {
          const active = item.href === '/admin' ? path === '/admin' : path.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-full px-3 py-1 text-sm ${active ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-600'}`}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
