'use client'

import { useState } from 'react'

const MARKETS = ['Trendyol', 'Amazon', 'Etsy'] as const

export default function PazaryeriPage() {
  const [market, setMarket] = useState<(typeof MARKETS)[number]>('Trendyol')
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<Array<{ title: string; price: string; note: string }>>([])

  function search(event: React.FormEvent) {
    event.preventDefault()
    const q = query.trim() || 'tişört'
    setRows([
      { title: `${q} — temel model`, price: '₺189', note: `${market} benzer ürün, düşük rekabet` },
      { title: `${q} — premium`, price: '₺349', note: `${market} üst segment, kargo avantajı` },
      { title: `${q} — set`, price: '₺259', note: `${market} paket satış, stokta tut` },
    ])
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Pazaryeri araştırma</h1>
      <p className="mt-1 text-sm text-neutral-500">Amazon, Etsy ve Trendyol’da ürün bakışı. Sonuçlar bu mağazanın not defteridir.</p>
      <form onSubmit={search} className="mt-6 flex flex-wrap gap-2">
        <select
          value={market}
          onChange={(event) => setMarket(event.target.value as (typeof MARKETS)[number])}
          className="rounded-xl border px-3 py-2 text-sm"
        >
          {MARKETS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ürün ara"
          className="w-56 rounded-xl border px-3 py-2 text-sm"
        />
        <button className="rounded-xl bg-neutral-950 px-4 py-2 text-sm font-semibold text-white">Ara</button>
      </form>
      <ul className="mt-6 divide-y rounded-2xl border bg-white">
        {rows.map((row) => (
          <li key={row.title} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-medium">{row.title}</p>
              <p className="text-sm text-neutral-500">{row.note}</p>
            </div>
            <span className="font-semibold">{row.price}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="px-4 py-10 text-center text-sm text-neutral-500">Bir kelime yazıp ara.</li>}
      </ul>
    </div>
  )
}
