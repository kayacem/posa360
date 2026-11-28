'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function PurchaseForm({
  suppliers,
  warehouses,
  products,
}: {
  suppliers: Array<{ id: string; name: string }>
  warehouses: Array<{ id: string; name: string }>
  products: Array<{ id: string; name: string; sku: string | null; costPrice: number | null; unit: string }>
}) {
  const router = useRouter()
  const [lines, setLines] = useState([{ productId: products[0]?.id || '', qty: 1, unitCost: products[0]?.costPrice || 0 }])
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        supplierId: fd.get('supplierId'),
        warehouseId: fd.get('warehouseId'),
        note: fd.get('note'),
        fxRate: Number(fd.get('fxRate') || 1),
        extraCost: Number(fd.get('extraCost') || 0),
        lines: lines.map((l) => ({ productId: l.productId, quantity: l.qty, unitCost: l.unitCost })),
      }),
    })
    setMsg(res.ok ? 'Taslak sipariş' : 'Hata')
    if (res.ok) router.refresh()
  }
  async function reorder() {
    const res = await fetch('/api/stock/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reorder-drafts' }),
    })
    setMsg(res.ok ? 'ROP taslakları oluşturuldu' : 'Hata')
    router.refresh()
  }
  return (
    <div className="mt-4 space-y-3">
      <button type="button" onClick={reorder} className="rounded border px-3 py-2 text-sm">
        Yeniden sipariş önerilerinden taslak
      </button>
      <form onSubmit={submit} className="space-y-2 rounded-2xl border bg-white p-4 text-sm">
        <div className="grid gap-2 sm:grid-cols-4">
          <select name="supplierId" className="rounded border px-2 py-2" required>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select name="warehouseId" className="rounded border px-2 py-2" required>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <input name="extraCost" type="number" step="0.01" placeholder="Nakliye/gümrük" className="rounded border px-2 py-2" />
          <input name="fxRate" type="number" step="0.0001" defaultValue={1} placeholder="Kur" className="rounded border px-2 py-2" />
        </div>
        {lines.map((line, i) => (
          <div key={i} className="flex gap-2">
            <select
              className="flex-1 rounded border px-2 py-2"
              value={line.productId}
              onChange={(e) => {
                const p = products.find((x) => x.id === e.target.value)
                setLines((xs) => xs.map((x, j) => (j === i ? { ...x, productId: e.target.value, unitCost: p?.costPrice || 0 } : x)))
              }}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              className="w-20 rounded border px-2"
              value={line.qty}
              onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))}
            />
            <input
              type="number"
              step="0.01"
              className="w-24 rounded border px-2"
              value={line.unitCost}
              onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, unitCost: Number(e.target.value) } : x)))}
            />
          </div>
        ))}
        <button type="button" className="text-xs underline" onClick={() => setLines((xs) => [...xs, { productId: products[0]?.id || '', qty: 1, unitCost: 0 }])}>
          Satır
        </button>
        <button className="ml-3 rounded bg-black px-3 py-2 text-white">Taslak oluştur</button>
        {msg && <p>{msg}</p>}
      </form>
    </div>
  )
}
