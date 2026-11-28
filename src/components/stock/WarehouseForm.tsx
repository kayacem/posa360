'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function WarehouseForm({ warehouseId, asLocation }: { warehouseId?: string; asLocation?: boolean }) {
  const router = useRouter()
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const body = Object.fromEntries(fd.entries())
    const res = await fetch('/api/stock/warehouses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, warehouseId, location: asLocation, allowNegative: fd.get('allowNegative') === 'on' }),
    })
    setMsg(res.ok ? 'Kaydedildi' : 'Hata')
    if (res.ok) router.refresh()
  }
  if (asLocation) {
    return (
      <form onSubmit={submit} className="mt-3 flex flex-wrap gap-1 text-xs">
        <input name="code" required placeholder="Raf kodu" className="rounded border px-2 py-1" />
        <input name="aisle" placeholder="Koridor" className="w-20 rounded border px-2 py-1" />
        <input name="shelf" placeholder="Raf" className="w-16 rounded border px-2 py-1" />
        <input name="bin" placeholder="Göz" className="w-16 rounded border px-2 py-1" />
        <button className="rounded bg-black px-2 py-1 text-white">Raf ekle</button>
      </form>
    )
  }
  return (
    <form onSubmit={submit} className="mt-4 grid gap-2 rounded-2xl border bg-white p-4 sm:grid-cols-4 text-sm">
      <input name="code" required placeholder="Kod (MAG, ARC)" className="rounded border px-2 py-2" />
      <input name="name" required placeholder="Ad" className="rounded border px-2 py-2" />
      <select name="kind" className="rounded border px-2 py-2">
        <option value="MAIN">Ana depo</option>
        <option value="STORE">Mağaza</option>
        <option value="BRANCH">Şube</option>
        <option value="VEHICLE">Araç stoğu</option>
        <option value="SUBCONTRACT">Fason</option>
      </select>
      <input name="address" placeholder="Adres" className="rounded border px-2 py-2" />
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" name="allowNegative" /> Negatif stok
      </label>
      <button className="rounded bg-black px-3 py-2 text-white">Depo ekle</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
