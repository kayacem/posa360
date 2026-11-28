'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import Link from 'next/link'

export default function RegisterPage() {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/customer/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Kayıt başarısız')
      setLoading(false)
      return
    }
    await signIn('credentials', { email: form.email, password: form.password, redirect: false })
    window.location.href = '/account'
  }

  return (
    <div className="container mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">Üye ol</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className="w-full rounded border px-3 py-2" placeholder="Ad" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" placeholder="Soyad" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" type="email" placeholder="E-posta" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" placeholder="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" type="password" minLength={8} placeholder="Şifre (en az 8)" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={loading} className="w-full rounded-lg bg-black py-2 text-white">
          {loading ? 'Kaydediliyor…' : 'Kayıt ol'}
        </button>
      </form>
      <p className="mt-4 text-sm">
        Hesabın var mı? <Link href="/login" className="underline">Giriş</Link>
      </p>
    </div>
  )
}
