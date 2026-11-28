'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function ProductionPanel({
  products,
  warehouses,
}: {
  products: Array<{ id: string; name: string; sku: string | null }>
  warehouses: Array<{ id: string; name: string }>
}) {
  const router = useRouter()
  const [lines, setLines] = useState([{ componentId: products[1]?.id || products[0]?.id || '', quantity: 1 }])
  const [msg, setMsg] = useState('')
  async function bom(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/production', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'bom',
        productId: fd.get('productId'),
        wasteRate: Number(fd.get('wasteRate') || 0) / 100,
        lines,
      }),
    })
    setMsg(res.ok ? 'Reçete kaydedildi' : 'Hata')
    router.refresh()
  }
  async function produce(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/production', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'produce',
        productId: fd.get('productId'),
        warehouseId: fd.get('warehouseId'),
        qty: Number(fd.get('qty')),
        unitCost: Number(fd.get('unitCost') || 0),
      }),
    })
    setMsg(res.ok ? 'Üretim kaydı' : 'Hata')
    router.refresh()
  }
  async function bundle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/production', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'bundle',
        productId: fd.get('productId'),
        lines,
      }),
    })
    setMsg(res.ok ? 'Set kaydedildi' : 'Hata')
    router.refresh()
  }
  return (
    <div className="mt-4 grid gap-4 md:grid-cols-3 text-sm">
      <form onSubmit={bom} className="rounded-2xl border bg-white p-4 space-y-2">
        <h2 className="font-semibold">Reçete (BOM)</h2>
        <select name="productId" className="w-full rounded border px-2 py-2">
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              Mamul: {p.name}
            </option>
          ))}
        </select>
        <input name="wasteRate" type="number" step="0.1" placeholder="Fire %" className="w-full rounded border px-2 py-2" />
        {lines.map((l, i) => (
          <div key={i} className="flex gap-1">
            <select
              className="flex-1 rounded border px-1"
              value={l.componentId}
              onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, componentId: e.target.value } : x)))}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              className="w-16 rounded border px-1"
              value={l.quantity}
              onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) } : x)))}
            />
          </div>
        ))}
        <button type="button" className="text-xs underline" onClick={() => setLines((xs) => [...xs, { componentId: products[0]?.id || '', quantity: 1 }])}>
          Hammadde
        </button>
        <button className="block rounded bg-black px-3 py-2 text-white">Reçeteyi kaydet</button>
      </form>
      <form onSubmit={produce} className="rounded-2xl border bg-white p-4 space-y-2">
        <h2 className="font-semibold">Üretim emri</h2>
        <select name="productId" className="w-full rounded border px-2 py-2">
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select name="warehouseId" className="w-full rounded border px-2 py-2">
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <input name="qty" type="number" required placeholder="Adet" className="w-full rounded border px-2 py-2" />
        <input name="unitCost" type="number" step="0.01" placeholder="Mamul maliyeti" className="w-full rounded border px-2 py-2" />
        <button className="rounded bg-black px-3 py-2 text-white">Üret (düş + gir)</button>
      </form>
      <form onSubmit={bundle} className="rounded-2xl border bg-white p-4 space-y-2">
        <h2 className="font-semibold">Set / paket ürün</h2>
        <select name="productId" className="w-full rounded border px-2 py-2">
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              Set: {p.name}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-500">Bileşenler soldaki satırlardan alınır. Satışta stoktan düşer.</p>
        <button className="rounded bg-black px-3 py-2 text-white">Set kaydet</button>
      </form>
      {msg && <p className="md:col-span-3">{msg}</p>}
    </div>
  )
}
