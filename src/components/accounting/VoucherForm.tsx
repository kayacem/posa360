'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function VoucherForm({ accounts }: { accounts: Array<{ code: string; name: string }> }) {
  const router = useRouter()
  const [lines, setLines] = useState([
    { accountCode: '100', debit: 0, credit: 0, description: '' },
    { accountCode: '120', debit: 0, credit: 0, description: '' },
  ])
  const [msg, setMsg] = useState('')
  const debit = lines.reduce((s, l) => s + Number(l.debit || 0), 0)
  const credit = lines.reduce((s, l) => s + Number(l.credit || 0), 0)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/accounting/vouchers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: fd.get('type'),
        date: fd.get('date'),
        description: fd.get('description'),
        lines,
      }),
    })
    const data = await res.json()
    setMsg(res.ok ? `Fiş ${data.voucher?.type}-${data.voucher?.number}` : data.error)
    if (res.ok) router.refresh()
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-2 rounded-2xl border bg-white p-4 text-sm">
      <div className="grid gap-2 sm:grid-cols-4">
        <select name="type" className="rounded border px-2 py-2">
          <option value="MAHSUP">Mahsup</option>
          <option value="TAHSILAT">Tahsilat</option>
          <option value="TEDIYE">Tediye</option>
          <option value="ACILIS">Açılış</option>
          <option value="KAPANIS">Kapanış</option>
        </select>
        <input name="date" type="date" required className="rounded border px-2 py-2" defaultValue={new Date().toISOString().slice(0, 10)} />
        <input name="description" placeholder="Açıklama" className="rounded border px-2 py-2 sm:col-span-2" />
      </div>
      {lines.map((line, i) => (
        <div key={i} className="grid gap-1 sm:grid-cols-12">
          <input
            list="acc-codes"
            className="rounded border px-2 py-1 font-mono sm:col-span-3"
            value={line.accountCode}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, accountCode: e.target.value } : x)))}
            placeholder="Hesap kodu"
          />
          <input
            className="rounded border px-2 py-1 sm:col-span-4"
            value={line.description}
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
            placeholder="Satır açıklama"
          />
          <input
            type="number"
            step="0.01"
            className="rounded border px-2 py-1 sm:col-span-2"
            value={line.debit || ''}
            placeholder="Borç"
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, debit: Number(e.target.value), credit: 0 } : x)))}
          />
          <input
            type="number"
            step="0.01"
            className="rounded border px-2 py-1 sm:col-span-2"
            value={line.credit || ''}
            placeholder="Alacak"
            onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, credit: Number(e.target.value), debit: 0 } : x)))}
          />
        </div>
      ))}
      <datalist id="acc-codes">
        {accounts.map((a) => (
          <option key={a.code} value={a.code}>
            {a.name}
          </option>
        ))}
      </datalist>
      <p className={Math.abs(debit - credit) < 0.005 ? 'text-emerald-700' : 'text-red-700'}>
        Borç {debit.toFixed(2)} · Alacak {credit.toFixed(2)}
      </p>
      <button type="button" className="text-xs underline" onClick={() => setLines((xs) => [...xs, { accountCode: '', debit: 0, credit: 0, description: '' }])}>
        Satır ekle
      </button>
      <button className="ml-3 rounded bg-black px-3 py-2 text-white">Fişi kaydet</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
