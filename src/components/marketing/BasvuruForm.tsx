'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

type Plan = {
  slug: string
  name: string
  monthlyPrice: number
  yearlyPrice: number
  description: string
}

function money(n: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n)
}

function Form() {
  const search = useSearchParams()
  const [plans, setPlans] = useState<Plan[]>([])
  const [iban, setIban] = useState('')
  const [accountName, setAccountName] = useState('POSA360')
  const [bank, setBank] = useState('')
  const [plan, setPlan] = useState(search.get('plan') || 'profesyonel')
  const [billing, setBilling] = useState(search.get('billing') === 'yearly' ? 'yearly' : 'monthly')
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState<{
    id: string
    amount: number
    paymentRef: string
    paymentStatus: string
    trialEndsAt?: string
    iban?: string
  } | null>(null)

  useEffect(() => {
    fetch('/api/app/plans')
      .then((r) => r.json())
      .then((data) => {
        setPlans(data.plans || [])
        setIban(data.billing?.iban || '')
        setAccountName(data.billing?.name || 'POSA360')
        setBank(data.billing?.bank || '')
        if (!search.get('plan') && data.plans?.[0]?.slug) setPlan(data.plans[0].slug)
      })
      .catch(() => undefined)
  }, [search])

  const selected = plans.find((p) => p.slug === plan) || plans[0]
  const amount = selected ? (billing === 'yearly' ? selected.yearlyPrice : selected.monthlyPrice) : 0

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/app/basvuru', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          company,
          email,
          phone,
          message,
          plan,
          billing,
          paymentMethod: 'havale',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Başvuru alınamadı')
      setDone({
        id: data.id,
        amount: data.amount,
        paymentRef: data.paymentRef,
        paymentStatus: data.paymentStatus,
        trialEndsAt: data.trialEndsAt,
        iban: data.billing?.iban,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Başvuru alınamadı')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Başvurunuz alındı</h2>
        <p className="mt-2 text-sm text-slate-600">
          Hesabınızı açıp sizi arayacağız. Tek hesapla tüm POSA360 ürünlerini 15 gün ücretsiz kullanırsınız.
        </p>
        <dl className="mt-6 space-y-2 text-sm">
          <div>
            <dt className="text-slate-500">Tutar</dt>
            <dd className="font-semibold">{money(done.amount)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Açıklama / referans</dt>
            <dd className="font-semibold">{done.paymentRef}</dd>
          </div>
          {(done.iban || iban) && (
            <div>
              <dt className="text-slate-500">IBAN</dt>
              <dd className="font-semibold">{done.iban || iban}</dd>
            </div>
          )}
        </dl>
        <p className="mt-4 text-sm text-slate-600">
          Deneme bitmeden ödeme yaparsanız paketiniz kesintisiz devam eder. Havale açıklamasına referansı yazın.
        </p>
        <Link href="/" className="mt-6 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white">
          Ana sayfa
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Paket başvurusu</h1>
      <p className="text-sm text-slate-500">
        Paketi seç, bilgilerini bırak. Hesabını biz açarız; tüm ürünleri 15 gün ücretsiz denersin.
      </p>
      <select className="w-full rounded-xl border px-3 py-2" value={plan} onChange={(e) => setPlan(e.target.value)}>
        {plans.map((p) => (
          <option key={p.slug} value={p.slug}>
            {p.name} · {money(billing === 'yearly' ? p.yearlyPrice : p.monthlyPrice)}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        <button
          type="button"
          className={`rounded-full px-3 py-1 text-sm ${billing === 'monthly' ? 'bg-teal-700 text-white' : 'border'}`}
          onClick={() => setBilling('monthly')}
        >
          Aylık
        </button>
        <button
          type="button"
          className={`rounded-full px-3 py-1 text-sm ${billing === 'yearly' ? 'bg-teal-700 text-white' : 'border'}`}
          onClick={() => setBilling('yearly')}
        >
          Yıllık
        </button>
      </div>
      {selected && (
        <p className="rounded-xl bg-teal-50 px-3 py-2 text-sm text-teal-900">
          {selected.name}: {money(amount)} · {billing === 'yearly' ? '365 gün' : '30 gün'}
        </p>
      )}
      <input required placeholder="Ad soyad" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      <input placeholder="Firma" value={company} onChange={(e) => setCompany(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      <input type="email" required placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      <input required placeholder="Telefon" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      <textarea placeholder="Not (isteğe bağlı)" value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border px-3 py-2" rows={3} />
      {iban ? (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm">
          <p className="font-semibold">Havale / EFT</p>
          <p>
            {accountName}
            {bank ? ` · ${bank}` : ''}
          </p>
          <p className="font-mono">{iban}</p>
          <p className="mt-1">Tutar {money(amount)}. Ödeme onaylanınca paket başlar; deneme süresi kaybolmaz.</p>
        </div>
      ) : (
        <p className="text-sm text-slate-600">
          Başvurudan sonra hesabını açıp seni ararız. Ödeme bilgisini deneme süresi içinde iletiriz.
        </p>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="w-full rounded-xl bg-teal-700 py-2 text-sm font-semibold text-white">
        {loading ? 'Gönderiliyor…' : '15 gün ücretsiz dene'}
      </button>
    </form>
  )
}

export function BasvuruForm() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7faf9] p-4">
      <div className="w-full max-w-lg">
        <Suspense fallback={<p>Yükleniyor…</p>}>
          <Form />
        </Suspense>
      </div>
    </div>
  )
}
