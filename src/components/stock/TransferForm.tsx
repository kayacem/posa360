'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function TransferForm({
  warehouses,
  products,
}: {
  warehouses: Array<{ id: string; name: string }>
  products: Array<{ id: string; name: string; sku: string | null; unit: string }>
}) {
  const router = useRouter()
  const [lines, setLines] = useState([{ productId: products[0]?.id || '', qty: 1 }])
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const created = await fetch('/api/stock/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        fromWarehouseId: fd.get('fromWarehouseId'),
        toWarehouseId: fd.get('toWarehouseId'),
        note: fd.get('note'),
        lines: lines.map((l) => ({ productId: l.productId, quantity: l.qty })),
      }),
    })
    const data = await created.json()
    if (created.ok && data.transfer?.id) {
      await fetch('/api/stock/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ship', id: data.transfer.id }),
      })
    }
    setMsg(created.ok ? 'Çıkış yapıldı, stok yolda' : data.error || 'Hata')
    if (created.ok) router.refresh()
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-2 rounded-2xl border bg-white p-4 text-sm">
      <div className="grid gap-2 sm:grid-cols-3">
        <select name="fromWarehouseId" className="rounded border px-2 py-2" required>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              Çıkış: {w.name}
            </option>
          ))}
        </select>
        <select name="toWarehouseId" className="rounded border px-2 py-2" required>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              Hedef: {w.name}
            </option>
          ))}
        </select>
        <input name="note" placeholder="Açıklama" className="rounded border px-2 py-2" />
      </div>
      {lines.map((line, i) => (
        <div key={i} className="flex gap-2">
          <select
            className="flex-1 rounded border px-2 py-2"
            value={line.productId}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, productId: e.target.value } : x)))}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            className="w-24 rounded border px-2"
            value={line.qty}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))}
          />
        </div>
      ))}
      <button type="button" className="text-xs underline" onClick={() => setLines((xs) => [...xs, { productId: products[0]?.id || '', qty: 1 }])}>
        Satır ekle
      </button>
      <button className="ml-3 rounded bg-black px-3 py-2 text-white">Çıkış yap</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
