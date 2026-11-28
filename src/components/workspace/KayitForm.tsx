'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { WORKSPACE_APPS } from '@/lib/workspace-apps'

const PLATFORM =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_PLATFORM_DOMAIN?.split(':')[0]) ||
  'posa360.com'

function Form() {
  const search = useSearchParams()
  const plan = search.get('plan') || 'profesyonel'
  const billing = search.get('billing') || 'monthly'
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ slug: string; email: string } | null>(null)
  const [loading, setLoading] = useState(false)

  function onNameChange(value: string) {
    setName(value)
    if (!slug) {
      setSlug(
        value
          .toLowerCase()
          .replace(/ğ/g, 'g')
          .replace(/ü/g, 'u')
          .replace(/ş/g, 's')
          .replace(/ı/g, 'i')
          .replace(/ö/g, 'o')
          .replace(/ç/g, 'c')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      )
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/app/kayit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug, contactPerson, email, password, plan, billing }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Kayıt başarısız')
      setResult({ slug: data.slug, email })
    } catch (err: any) {
      setError(err.message || 'Kayıt başarısız')
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    const host = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? `${result.slug}.localhost:${window.location.port || '43210'}`
      : `${result.slug}.${PLATFORM}`
    const protocol = host.includes('localhost') ? 'http' : 'https'
    return (
      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Hesabın hazır</h2>
        <p className="mt-2 text-sm text-neutral-600">Aşağıdaki bilgiyi sakla. Giriş buradan yapılır.</p>
        <dl className="mt-6 space-y-2 text-sm">
          <div><dt className="text-neutral-500">Adres</dt><dd className="font-semibold">{host}</dd></div>
          <div><dt className="text-neutral-500">Kullanıcı adı</dt><dd className="font-semibold">{result.email}</dd></div>
          <div><dt className="text-neutral-500">Şifre</dt><dd>Az önce yazdığın şifre</dd></div>
        </dl>
        <a href={`${protocol}://${host}/login`} className="mt-6 inline-flex rounded-xl bg-neutral-950 px-4 py-2 text-sm font-semibold text-white">
          {host} adresinden giriş yap
        </a>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Kurulum kaydı</h1>
      <p className="text-sm text-neutral-500">Paket: {plan} · 14 gün deneme. Adres slug.posa360.com olur.</p>
      <ul className="grid grid-cols-2 gap-1 text-xs text-neutral-600">
        {WORKSPACE_APPS.map((app) => (
          <li key={app.id}>· {app.title}</li>
        ))}
      </ul>
      <input required placeholder="İşletme adı (ör. Cemshop)" value={name} onChange={(e) => onNameChange(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      <div className="flex items-center gap-2">
        <input required pattern="[a-z0-9-]+" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} className="flex-1 rounded-xl border px-3 py-2" />
        <span className="text-sm text-neutral-500">.{PLATFORM}</span>
      </div>
      <input placeholder="Yetkili adı" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      <input type="email" required placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      <input type="password" required minLength={8} placeholder="Şifre (min 8)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="w-full rounded-xl bg-neutral-950 py-2 text-sm font-semibold text-white">
        {loading ? 'Açılıyor…' : 'Hesabı aç'}
      </button>
      <p className="text-center text-sm text-neutral-500">
        Hesabın var mı? <Link href="/login" className="underline">Giriş</Link>
      </p>
    </form>
  )
}

export function KayitForm() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f4f6] p-4">
      <div className="w-full max-w-lg">
        <Suspense fallback={<p>Yükleniyor…</p>}>
          <Form />
        </Suspense>
      </div>
    </div>
  )
}
