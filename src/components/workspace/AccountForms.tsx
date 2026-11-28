'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const router = useRouter()
  const [form, setForm] = useState({ name, email, phone })
  const [msg, setMsg] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const res = await fetch('/api/merchant/account', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'profile', ...form }),
    })
    const data = await res.json()
    setMsg(res.ok ? 'Kaydedildi' : data.error || 'Hata')
    if (res.ok) router.refresh()
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border px-3 py-2" placeholder="Ad" />
      <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border px-3 py-2" placeholder="E-posta" />
      <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border px-3 py-2" placeholder="Telefon" />
      <button className="rounded-xl bg-neutral-950 px-4 py-2 text-sm font-semibold text-white">Kaydet</button>
      {msg && <p className="text-sm text-neutral-600">{msg}</p>}
    </form>
  )
}

export function PasswordForm() {
  const [currentPassword, setCurrent] = useState('')
  const [newPassword, setNext] = useState('')
  const [msg, setMsg] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const res = await fetch('/api/merchant/account', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'password', currentPassword, newPassword }),
    })
    const data = await res.json()
    setMsg(res.ok ? 'Şifre güncellendi' : data.error || 'Hata')
    if (res.ok) {
      setCurrent('')
      setNext('')
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input type="password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} className="w-full rounded-xl border px-3 py-2" placeholder="Mevcut şifre" />
      <input type="password" value={newPassword} onChange={(e) => setNext(e.target.value)} minLength={8} className="w-full rounded-xl border px-3 py-2" placeholder="Yeni şifre" />
      <button className="rounded-xl bg-neutral-950 px-4 py-2 text-sm font-semibold text-white">Şifreyi güncelle</button>
      {msg && <p className="text-sm text-neutral-600">{msg}</p>}
    </form>
  )
}

export function PlanSwitch({
  current,
  plans,
}: {
  current: string
  plans: { slug: string; name: string; monthlyPrice: number; yearlyPrice: number; description: string }[]
}) {
  const router = useRouter()
  const [msg, setMsg] = useState('')
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly')

  async function choose(slug: string) {
    const res = await fetch('/api/merchant/account', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'plan', plan: slug, billing }),
    })
    const data = await res.json()
    setMsg(res.ok ? `${slug} paketine geçildi` : data.error || 'Hata')
    if (res.ok) router.refresh()
  }

  return (
    <div>
      <div className="mb-3 flex gap-2 text-sm">
        <button type="button" onClick={() => setBilling('monthly')} className={`rounded-full px-3 py-1 ${billing === 'monthly' ? 'bg-neutral-950 text-white' : 'bg-white'}`}>Aylık</button>
        <button type="button" onClick={() => setBilling('yearly')} className={`rounded-full px-3 py-1 ${billing === 'yearly' ? 'bg-neutral-950 text-white' : 'bg-white'}`}>Yıllık</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.slug} className={`rounded-2xl border bg-white p-4 ${plan.slug === current ? 'border-neutral-950' : 'border-black/10'}`}>
            <h3 className="font-semibold">{plan.name}</h3>
            <p className="mt-1 text-sm text-neutral-500">{plan.description}</p>
            <p className="mt-3 text-xl font-semibold">
              {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(
                billing === 'yearly' ? plan.yearlyPrice / 12 : plan.monthlyPrice
              )}
              <span className="text-sm font-normal text-neutral-500"> / ay</span>
            </p>
            <button
              type="button"
              onClick={() => choose(plan.slug)}
              disabled={plan.slug === current}
              className="mt-3 w-full rounded-xl bg-neutral-950 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              {plan.slug === current ? 'Aktif paket' : 'Bu pakete geç'}
            </button>
          </article>
        ))}
      </div>
      {msg && <p className="mt-3 text-sm text-neutral-600">{msg}</p>}
    </div>
  )
}
