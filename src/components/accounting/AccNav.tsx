'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  ['/admin/accounting', 'Özet'],
  ['/admin/accounting/coa', 'Hesap planı'],
  ['/admin/accounting/vouchers', 'Yevmiye'],
  ['/admin/accounting/ledger', 'Kebir / mizan'],
  ['/admin/accounting/partners', 'Cari'],
  ['/admin/accounting/invoices', 'Fatura / e-belge'],
  ['/admin/accounting/cash', 'Kasa / banka'],
  ['/admin/accounting/checks', 'Çek / senet'],
  ['/admin/accounting/assets', 'Duran varlık'],
  ['/admin/accounting/payroll', 'Bordro'],
  ['/admin/accounting/tax', 'Vergi'],
  ['/admin/accounting/reports', 'Mali tablolar'],
  ['/admin/accounting/edefter', 'e-Defter'],
  ['/admin/accounting/fx', 'Döviz'],
  ['/admin/accounting/inbox', 'Belge paylaşımı'],
  ['/admin/accounting/mobile', 'Mobil'],
  ['/admin/accounting/settings', 'Ayarlar'],
]

export function AccNav() {
  const path = usePathname()
  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto pb-1 text-sm">
      {LINKS.map(([href, label]) => {
        const on = href === '/admin/accounting' ? path === href : path.startsWith(href)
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
