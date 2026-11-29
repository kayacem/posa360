'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

function ResetForm() {
  const token = useSearchParams().get('token')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function requestReset(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMsg('')
    await fetch('/api/app/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    setMsg('Varsa e-posta gönderildi. Gelen kutunu ve spam klasörünü kontrol et.')
    setLoading(false)
  }

  async function setNew(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMsg('')
    const res = await fetch('/api/app/password-reset', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    })
    const data = await res.json()
    if (res.ok) setMsg('Şifre güncellendi. Giriş yapabilirsin.')
    else setError(data.error || 'İşlem başarısız')
    setLoading(false)
  }

  const inputClass =
    'block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 sm:text-sm'

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {token ? 'Yeni şifre belirle' : 'Şifremi unuttum'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {token
          ? 'En az 8 karakterlik yeni şifreni yaz.'
          : 'Kayıtlı e-postana sıfırlama bağlantısı göndeririz.'}
      </p>
      {token ? (
        <form onSubmit={setNew} className="mt-6 space-y-4">
          <input
            className={inputClass}
            type="password"
            minLength={8}
            required
            placeholder="Yeni şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            disabled={loading}
            className="flex w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Kaydediliyor…' : 'Şifreyi kaydet'}
          </button>
        </form>
      ) : (
        <form onSubmit={requestReset} className="mt-6 space-y-4">
          <input
            className={inputClass}
            type="email"
            required
            placeholder="E-posta"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            disabled={loading}
            className="flex w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Gönderiliyor…' : 'Bağlantı gönder'}
          </button>
        </form>
      )}
      {msg && <p className="mt-3 text-sm text-teal-800">{msg}</p>}
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
      <p className="mt-6 text-center text-sm text-slate-600">
        <Link href="/musteri/login" className="font-semibold text-teal-700 hover:underline">
          Girişe dön
        </Link>
      </p>
    </div>
  )
}

export default function MusteriSifrePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-lg font-bold text-white">
            P
          </span>
          <span className="text-xl font-semibold tracking-tight text-slate-900">POSA360</span>
        </div>
        <Suspense fallback={<p className="text-center text-sm text-slate-500">Yükleniyor…</p>}>
          <ResetForm />
        </Suspense>
      </div>
    </main>
  )
}
