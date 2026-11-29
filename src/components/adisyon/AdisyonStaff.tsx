'use client'

import { useCallback, useEffect, useState } from 'react'
import { adisyonApi, adisyonSession } from '@/lib/adisyon-client'

type Staff = { id: number; name: string; role: string; pinCode?: string | null; isActive?: boolean }

export function AdisyonStaff() {
  const [rows, setRows] = useState<Staff[]>([])
  const [branchId, setBranchId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [role, setRole] = useState('waiter')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const sess = await adisyonSession()
    setBranchId(sess.branchId)
    const list = await adisyonApi<Staff[]>('/panel/staff')
    setRows(Array.isArray(list) ? list : [])
  }, [])

  useEffect(() => {
    load().catch((e) => setMsg(e.message))
  }, [load])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    await adisyonApi('/panel/staff', {
      method: 'POST',
      body: JSON.stringify({ name, pinCode: pin, role, branchId, password: pin }),
    })
    setName('')
    setPin('')
    await load()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Personel PIN</h1>
      <p className="text-sm text-slate-500">Garson / kasiyer / mutfak · 4 haneli PIN ile salon girişi</p>
      {msg && <p className="mt-2 text-sm text-rose-600">{msg}</p>}
      <form onSubmit={add} className="mt-4 grid gap-2 rounded-2xl border bg-white p-4 sm:grid-cols-4">
        <input className="rounded-lg border px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ad" />
        <input className="rounded-lg border px-3 py-2" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN 4 hane" maxLength={6} />
        <select className="rounded-lg border px-3 py-2" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="waiter">Garson</option>
          <option value="cashier">Kasiyer</option>
          <option value="kitchen">Mutfak</option>
          <option value="tenant_admin">Yönetici</option>
        </select>
        <button className="rounded-lg bg-neutral-950 px-3 py-2 text-white">Ekle</button>
      </form>
      <ul className="mt-6 divide-y rounded-2xl border bg-white">
        {rows.map((r) => (
          <li key={r.id} className="flex justify-between px-4 py-3 text-sm">
            <span>{r.name}</span>
            <span className="text-slate-500">
              {r.role} · PIN {r.pinCode || '—'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
