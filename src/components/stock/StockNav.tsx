'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  ['/admin/stock', 'Özet'],
  ['/admin/stock/cards', 'Stok kartları'],
  ['/admin/stock/warehouses', 'Depolar'],
  ['/admin/stock/movements', 'Hareketler'],
  ['/admin/stock/transfers', 'Transfer'],
  ['/admin/stock/counts', 'Sayım'],
  ['/admin/stock/purchases', 'Satın alma'],
  ['/admin/stock/suppliers', 'Tedarikçi'],
  ['/admin/stock/production', 'Üretim / reçete'],
  ['/admin/stock/alerts', 'Uyarılar'],
  ['/admin/stock/reports', 'Raporlar'],
  ['/admin/stock/labels', 'Etiket / barkod'],
  ['/admin/stock/mobile', 'Mobil sayım'],
  ['/admin/stock/settings', 'Ayarlar'],
]

export function StockNav() {
  const path = usePathname()
  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto pb-1 text-sm">
      {LINKS.map(([href, label]) => {
        const on = href === '/admin/stock' ? path === href : path.startsWith(href)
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
