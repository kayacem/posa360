'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function InvoiceForm({
  partners,
  products,
}: {
  partners: Array<{ id: string; title: string }>
  products: Array<{ id: string; name: string; price: number; vatRate: number }>
}) {
  const router = useRouter()
  const [lines, setLines] = useState([{ description: '', qty: 1, price: 0, vatRate: 0.2, withholdingRate: 0, discount: 0 }])
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/accounting/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: fd.get('kind'),
        partnerId: fd.get('partnerId'),
        eDocType: fd.get('eDocType'),
        currency: fd.get('currency'),
        fxRate: fd.get('fxRate'),
        date: fd.get('date'),
        dueDate: fd.get('dueDate'),
        send: fd.get('send') === 'on',
        lines,
      }),
    })
    const data = await res.json()
    setMsg(res.ok ? `Fatura ${data.invoice?.number}` : data.error)
    if (res.ok) router.refresh()
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-2 rounded-2xl border bg-white p-4 text-sm">
      <div className="grid gap-2 sm:grid-cols-4">
        <select name="kind" className="rounded border px-2 py-2">
          <option value="SALE">Satış</option>
          <option value="PURCHASE">Alış</option>
          <option value="RETURN_SALE">Satış iade</option>
          <option value="RETURN_PURCHASE">Alış iade</option>
        </select>
        <select name="partnerId" required className="rounded border px-2 py-2">
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <select name="eDocType" className="rounded border px-2 py-2">
          <option value="EARSIV">e-Arşiv</option>
          <option value="EFATURA">e-Fatura</option>
          <option value="EIRSALIYE">e-İrsaliye</option>
          <option value="ESMM">e-SMM</option>
          <option value="EMUSTAHSIL">e-Müstahsil</option>
          <option value="PAPER">Kağıt</option>
        </select>
        <input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="rounded border px-2 py-2" />
        <input name="dueDate" type="date" className="rounded border px-2 py-2" />
        <select name="currency" className="rounded border px-2 py-2">
          <option>TRY</option>
          <option>USD</option>
          <option>EUR</option>
        </select>
        <input name="fxRate" type="number" step="0.0001" defaultValue={1} className="rounded border px-2 py-2" />
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" name="send" /> GİB kuyruğuna al
        </label>
      </div>
      {lines.map((line, i) => (
        <div key={i} className="grid gap-1 sm:grid-cols-6">
          <select
            className="rounded border px-1 sm:col-span-2"
            value={line.description}
            onChange={(e) => {
              const p = products.find((x) => x.name === e.target.value)
              setLines((xs) =>
                xs.map((x, j) =>
                  j === i ? { ...x, description: e.target.value, price: p?.price || x.price, vatRate: p?.vatRate || x.vatRate } : x
                )
              )
            }}
          >
            <option value="">Kalem</option>
            {products.map((p) => (
              <option key={p.id}>{p.name}</option>
            ))}
          </select>
          <input
            type="number"
            className="rounded border px-1"
            value={line.qty}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))}
          />
          <input
            type="number"
            step="0.01"
            className="rounded border px-1"
            value={line.price}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)))}
          />
          <input
            type="number"
            step="0.01"
            className="rounded border px-1"
            value={line.vatRate}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, vatRate: Number(e.target.value) } : x)))}
          />
          <input
            type="number"
            step="0.01"
            className="rounded border px-1"
            placeholder="tevkifat"
            value={line.withholdingRate}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, withholdingRate: Number(e.target.value) } : x)))}
          />
        </div>
      ))}
      <button type="button" className="text-xs underline" onClick={() => setLines((xs) => [...xs, { description: '', qty: 1, price: 0, vatRate: 0.2, withholdingRate: 0, discount: 0 }])}>
        Satır
      </button>
      <button className="ml-3 rounded bg-black px-3 py-2 text-white">Fatura + muhasebe fişi</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
