'use client'

import { useCallback, useEffect, useState } from 'react'
import { adisyonApi, adisyonSession } from '@/lib/adisyon-client'

type Table = { id: number; name: string; zone: string; status: string; qrToken?: string }

export function AdisyonTables() {
  const [tables, setTables] = useState<Table[]>([])
  const [branchId, setBranchId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [zone, setZone] = useState('Salon')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const sess = await adisyonSession()
    setBranchId(sess.branchId)
    const rows = await adisyonApi<Table[]>('/tables')
    setTables(Array.isArray(rows) ? rows : [])
  }, [])

  useEffect(() => {
    load().catch((e) => setMsg(e.message))
  }, [load])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!branchId) return
    await adisyonApi('/tables', { method: 'POST', body: JSON.stringify({ branchId, name, zone }) })
    setName('')
    await load()
  }

  async function remove(id: number) {
    if (!confirm('Masa silinsin mi?')) return
    await adisyonApi(`/tables/${id}`, { method: 'DELETE' })
    await load()
  }

  async function regen(id: number) {
    await adisyonApi(`/tables/${id}/regenerate-qr`, { method: 'POST', body: '{}' })
    await load()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Masalar</h1>
      <p className="text-sm text-slate-500">Bölge, QR ve masa kartı · Posa tables API</p>
      {msg && <p className="mt-2 text-sm text-rose-600">{msg}</p>}
      <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
        <input className="rounded-lg border px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} placeholder="Masa 7" />
        <input className="rounded-lg border px-3 py-2" value={zone} onChange={(e) => setZone(e.target.value)} placeholder="Salon" />
        <button className="rounded-lg bg-neutral-950 px-3 py-2 text-white">Masa ekle</button>
      </form>
      <ul className="mt-6 divide-y rounded-2xl border bg-white">
        {tables.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span>
              {t.zone} · {t.name} · {t.status}
            </span>
            <span className="flex gap-3">
              <button className="underline" onClick={() => regen(t.id)}>
                QR yenile
              </button>
              <button className="text-rose-600 underline" onClick={() => remove(t.id)}>
                Sil
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
