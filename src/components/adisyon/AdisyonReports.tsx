'use client'

import { useEffect, useState } from 'react'
import { adisyonApi, money } from '@/lib/adisyon-client'

export function AdisyonReports() {
  const [daily, setDaily] = useState<{ date?: string; cash?: number; card?: number; total?: number; paymentCount?: number } | null>(null)
  const [monthly, setMonthly] = useState<{ income?: number; cash?: number; card?: number; expenses?: number; net?: number } | null>(null)
  const [products, setProducts] = useState<Array<{ name?: string; quantity?: number; total?: number }>>([])
  const [msg, setMsg] = useState('')

  useEffect(() => {
    Promise.all([
      adisyonApi<typeof daily>('/reports/daily'),
      adisyonApi<typeof monthly>('/reports/monthly'),
      adisyonApi<unknown>('/reports/products'),
    ])
      .then(([d, m, p]) => {
        setDaily(d)
        setMonthly(m)
        const list = Array.isArray(p) ? p : ((p as { rows?: unknown[] })?.rows || [])
        setProducts(
          (list as Array<Record<string, unknown>>).map((row) => ({
            name: String(row.name || row.productName || row.menuItemName || ''),
            quantity: Number(row.quantity || row.qty || 0),
            total: Number(row.total || row.amount || 0),
          }))
        )
      })
      .catch((e) => setMsg(e.message))
  }, [])

  return (
    <div>
      <h1 className="text-2xl font-bold">Rapor</h1>
      <p className="text-sm text-slate-500">Günlük ciro, nakit/kart, ürün kırılımı</p>
      {msg && <p className="mt-2 text-sm text-rose-600">{msg}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Bugün', money(Number(daily?.total || 0))],
          ['Nakit', money(Number(daily?.cash || 0))],
          ['Kart', money(Number(daily?.card || 0))],
          ['Ay net', money(Number(monthly?.net || 0))],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-4">
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <section className="mt-6 rounded-2xl border bg-white p-4">
        <h2 className="font-semibold">Ürün satışı</h2>
        <ul className="mt-3 text-sm">
          {products.slice(0, 30).map((p, i) => (
            <li key={`${p.name}-${i}`} className="flex justify-between py-1">
              <span>
                {p.name} · {p.quantity}
              </span>
              <span>{money(Number(p.total))}</span>
            </li>
          ))}
          {products.length === 0 && <p className="text-slate-500">Kayıt yok</p>}
        </ul>
      </section>
    </div>
  )
}
