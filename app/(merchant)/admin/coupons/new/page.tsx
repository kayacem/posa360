'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NewCouponPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    code: '',
    type: 'percentage',
    value: '10',
    minOrderAmount: '',
    usageLimit: '',
    endsAt: '',
  })
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Kaydedilemedi')
      return
    }
    router.push('/admin/coupons')
  }

  return (
    <div className="max-w-lg">
      <h1 className="mb-6 text-2xl font-bold">Yeni kupon</h1>
      <form onSubmit={submit} className="space-y-3 rounded-2xl border bg-white p-5">
        <input className="w-full rounded border px-3 py-2" placeholder="Kod" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <select className="w-full rounded border px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="percentage">Yüzde</option>
          <option value="fixed">Tutar</option>
        </select>
        <input className="w-full rounded border px-3 py-2" type="number" placeholder="Değer" required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" type="number" placeholder="Min sepet" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" type="number" placeholder="Kullanım limiti" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" type="date" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="rounded-lg bg-black px-4 py-2 text-white">Kaydet</button>
      </form>
    </div>
  )
}
