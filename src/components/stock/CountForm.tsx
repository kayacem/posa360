'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function CountForm({
  warehouses,
  products,
  frozen,
}: {
  warehouses: Array<{ id: string; name: string }>
  products: Array<{ id: string; name: string; sku: string | null; barcode: string | null; unit: string }>
  frozen: boolean
}) {
  const router = useRouter()
  const [lines, setLines] = useState(products.slice(0, 8).map((p) => ({ productId: p.id, countedQty: 0 })))
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/counts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        warehouseId: fd.get('warehouseId'),
        kind: fd.get('kind'),
        freeze: fd.get('freeze') === 'on',
        post: fd.get('post') === 'on',
        lines,
      }),
    })
    setMsg(res.ok ? 'Sayım kaydedildi' : 'Hata')
    if (res.ok) router.refresh()
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-2 rounded-2xl border bg-white p-4 text-sm">
      <div className="flex flex-wrap gap-2">
        <select name="warehouseId" className="rounded border px-2 py-2">
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <select name="kind" className="rounded border px-2 py-2">
          <option value="GENERAL">Genel sayım</option>
          <option value="CYCLE">Döngüsel</option>
        </select>
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" name="freeze" /> Hareketleri dondur
        </label>
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" name="post" defaultChecked /> Farkları onayla
        </label>
      </div>
      {frozen && <p className="text-amber-700">Sayım sırasında diğer hareketler kapalı.</p>}
      {lines.map((line, i) => {
        const p = products.find((x) => x.id === line.productId)
        return (
          <div key={line.productId} className="flex items-center gap-2">
            <span className="flex-1">
              {p?.name} {p?.barcode ? `(${p.barcode})` : ''}
            </span>
            <input
              type="number"
              className="w-24 rounded border px-2 py-1"
              value={line.countedQty}
              onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, countedQty: Number(e.target.value) } : x)))}
            />
          </div>
        )
      })}
      <button className="rounded bg-black px-3 py-2 text-white">Sayımı kaydet</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
