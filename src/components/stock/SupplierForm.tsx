'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function SupplierForm() {
  const router = useRouter()
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    })
    setMsg(res.ok ? 'Kaydedildi' : 'Hata')
    if (res.ok) {
      e.currentTarget.reset()
      router.refresh()
    }
  }
  return (
    <form onSubmit={submit} className="mt-4 grid gap-2 rounded-2xl border bg-white p-4 sm:grid-cols-3 text-sm">
      <input name="name" required placeholder="Unvan" className="rounded border px-2 py-2" />
      <input name="email" placeholder="E-posta" className="rounded border px-2 py-2" />
      <input name="phone" placeholder="Telefon" className="rounded border px-2 py-2" />
      <input name="taxNumber" placeholder="VKN / TCKN" className="rounded border px-2 py-2" />
      <input name="paymentTermDays" type="number" placeholder="Ödeme vadesi (gün)" className="rounded border px-2 py-2" />
      <input name="leadTimeDays" type="number" defaultValue={7} placeholder="Teslim süresi" className="rounded border px-2 py-2" />
      <input name="address" placeholder="Adres" className="rounded border px-2 py-2 sm:col-span-3" />
      <button className="rounded bg-black px-3 py-2 text-white">Tedarikçi ekle</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
