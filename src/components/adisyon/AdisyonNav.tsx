'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  ['/admin/adisyon', 'Salon'],
  ['/admin/adisyon/kitchen', 'Mutfak'],
  ['/admin/adisyon/menu', 'Menü'],
  ['/admin/adisyon/tables', 'Masalar'],
  ['/admin/adisyon/staff', 'Personel'],
  ['/admin/adisyon/reports', 'Rapor'],
  ['/admin/adisyon/qr', 'QR menü'],
  ['/admin/adisyon/settings', 'Ayarlar'],
]

export function AdisyonNav() {
  const path = usePathname()
  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto pb-1 text-sm">
      {LINKS.map(([href, label]) => {
        const on = href === '/admin/adisyon' ? path === href : path.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={`shrink-0 rounded-full px-3 py-1 ${on ? 'bg-neutral-950 text-white' : 'border bg-white'}`}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
