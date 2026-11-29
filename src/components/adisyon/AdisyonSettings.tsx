'use client'

import { useEffect, useState } from 'react'
import { adisyonApi, adisyonSession } from '@/lib/adisyon-client'

export function AdisyonSettings() {
  const [pin, setPin] = useState('')
  const [slug, setSlug] = useState('')
  const [qr, setQr] = useState(true)
  const [call, setCall] = useState(true)
  const [msg, setMsg] = useState('')
  const [synced, setSynced] = useState('')

  useEffect(() => {
    Promise.all([adisyonSession(), adisyonApi<Record<string, unknown>>('/panel/settings')])
      .then(([s, st]) => {
        setPin(s.adminPin)
        setSlug(s.slug)
        setQr(Boolean(st.qrOrderEnabled ?? true))
        setCall(Boolean(st.waiterCallEnabled ?? true))
      })
      .catch((e) => setMsg(e.message))
  }, [])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    await adisyonApi('/panel/settings', {
      method: 'PATCH',
      body: JSON.stringify({ qrOrderEnabled: qr, waiterCallEnabled: call }),
    })
    setMsg('Kaydedildi')
  }

  async function syncMenu() {
    const res = await fetch('/api/adisyon/sync-menu', { method: 'POST' })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Aktarılamadı')
    setSynced(`${data.synced || 0} ürün aktarıldı`)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Ayarlar</h1>
      <p className="text-sm text-slate-500">İşletme slug {slug || '—'} · yönetici PIN {pin || '—'}</p>
      {msg && <p className="mt-2 text-sm text-emerald-700">{msg}</p>}
      <form onSubmit={save} className="mt-6 space-y-3 rounded-2xl border bg-white p-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={qr} onChange={(e) => setQr(e.target.checked)} />
          QR sipariş açık
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={call} onChange={(e) => setCall(e.target.checked)} />
          Garson çağır
        </label>
        <button className="rounded-lg bg-neutral-950 px-3 py-2 text-white">Kaydet</button>
      </form>
      <div className="mt-4 rounded-2xl border bg-white p-4">
        <h2 className="font-semibold">E-ticaret kataloğundan menü</h2>
        <p className="mt-1 text-sm text-slate-500">Aktif ürünler Posa menüsüne sku=p360:id ile yazılır. Kapanan adisyon stok ve muhasebeye işler.</p>
        <button
          className="mt-3 rounded-lg border px-3 py-2"
          onClick={() =>
            syncMenu()
              .then(() => setMsg('Menü aktarıldı'))
              .catch((e) => setMsg(e.message))
          }
        >
          Katalogdan aktar
        </button>
        {synced && <p className="mt-2 text-sm">{synced}</p>}
      </div>
    </div>
  )
}
