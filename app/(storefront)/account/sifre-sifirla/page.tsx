'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'

export default function ResetPage() {
  const token = useSearchParams().get('token')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')

  async function requestReset(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/customer/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    setMsg('Varsa e-posta gönderildi.')
  }

  async function setNew(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/customer/password-reset', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    })
    const data = await res.json()
    setMsg(res.ok ? 'Şifre güncellendi. Giriş yapabilirsiniz.' : data.error)
  }

  return (
    <div className="container mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">Şifre sıfırla</h1>
      {token ? (
        <form onSubmit={setNew} className="space-y-3">
          <input className="w-full rounded border px-3 py-2" type="password" minLength={8} required placeholder="Yeni şifre" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="w-full rounded-lg bg-black py-2 text-white">Kaydet</button>
        </form>
      ) : (
        <form onSubmit={requestReset} className="space-y-3">
          <input className="w-full rounded border px-3 py-2" type="email" required placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="w-full rounded-lg bg-black py-2 text-white">Bağlantı gönder</button>
        </form>
      )}
      {msg && <p className="mt-3 text-sm text-gray-600">{msg}</p>}
    </div>
  )
}
