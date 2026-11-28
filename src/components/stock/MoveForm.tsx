'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const KINDS = [
  ['PURCHASE', 'Satın alma girişi'],
  ['PRODUCTION_IN', 'Üretimden giriş'],
  ['CUSTOMER_RETURN', 'Müşteri iadesi'],
  ['COUNT_PLUS', 'Sayım fazlası'],
  ['OPENING', 'Devir'],
  ['SALE', 'Satış çıkışı'],
  ['SUPPLIER_RETURN', 'Tedarikçiye iade'],
  ['WASTE', 'Fire / zayiat'],
  ['COUNT_MINUS', 'Sayım eksiği'],
  ['CONSUMPTION', 'Sarf'],
]

export function MoveForm({
  products,
  warehouses,
}: {
  products: Array<{ id: string; name: string; sku: string | null; unit: string }>
  warehouses: Array<{ id: string; name: string }>
}) {
  const router = useRouter()
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/move', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    })
    const data = await res.json()
    setMsg(res.ok ? 'Hareket kaydedildi' : data.error)
    if (res.ok) router.refresh()
  }
  return (
    <form onSubmit={submit} className="grid gap-2 rounded-2xl border bg-white p-4 sm:grid-cols-4">
      <select name="productId" required className="rounded border px-2 py-2 text-sm sm:col-span-2">
        {products.map((p) => (
          <option key={p.id} value={p.id}>
            {p.sku || ''} {p.name}
          </option>
        ))}
      </select>
      <select name="warehouseId" required className="rounded border px-2 py-2 text-sm">
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
      <select name="kind" className="rounded border px-2 py-2 text-sm">
        {KINDS.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <input name="quantity" type="number" min="1" required placeholder="Miktar" className="rounded border px-2 py-2 text-sm" />
      <input name="unitCost" type="number" step="0.01" placeholder="Birim maliyet" className="rounded border px-2 py-2 text-sm" />
      <input name="lotCode" placeholder="Lot / parti" className="rounded border px-2 py-2 text-sm" />
      <input name="expiryDate" type="date" className="rounded border px-2 py-2 text-sm" />
      <input name="serial" placeholder="Seri no" className="rounded border px-2 py-2 text-sm" />
      <input name="documentNo" placeholder="Belge no" className="rounded border px-2 py-2 text-sm" />
      <input name="note" placeholder="Açıklama" className="rounded border px-2 py-2 text-sm sm:col-span-2" />
      <input name="extraCost" type="number" step="0.01" placeholder="Nakliye/gümrük" className="rounded border px-2 py-2 text-sm" />
      <input name="fxRate" type="number" step="0.0001" placeholder="Kur" className="rounded border px-2 py-2 text-sm" />
      <button className="rounded-lg bg-black px-3 py-2 text-sm text-white">Hareket kaydet</button>
      {msg && <p className="sm:col-span-4 text-sm">{msg}</p>}
    </form>
  )
}
