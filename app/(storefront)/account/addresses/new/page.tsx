'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NewAddressPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    title: 'Ev',
    firstName: '',
    lastName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    il: 'İstanbul',
    ilce: '',
    postalCode: '',
    isDefault: true,
  })
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/customer/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) {
      setError('Kaydedilemedi')
      return
    }
    router.push('/account/addresses')
  }

  return (
    <div className="container mx-auto max-w-lg px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold">Yeni adres</h1>
      <form onSubmit={submit} className="space-y-3">
        {Object.entries({ title: 'Başlık', firstName: 'Ad', lastName: 'Soyad', phone: 'Telefon', addressLine1: 'Adres', ilce: 'İlçe', postalCode: 'Posta kodu' }).map(
          ([key, label]) => (
            <input
              key={key}
              required={key !== 'addressLine2'}
              className="w-full rounded border px-3 py-2"
              placeholder={label}
              value={(form as Record<string, string | boolean>)[key] as string}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          )
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
          Varsayılan adres
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="rounded-lg bg-black px-4 py-2 text-white">Kaydet</button>
      </form>
    </div>
  )
}
