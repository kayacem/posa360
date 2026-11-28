'use client'

import { useState } from 'react'

export function BulkImport() {
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const file = fd.get('file') as File
    const csv = file ? await file.text() : String(fd.get('csv') || '')
    const res = await fetch('/api/stock/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv, mode: fd.get('mode') }),
    })
    const data = await res.json()
    setMsg(res.ok ? `${data.updated} satır güncellendi` : data.error)
  }
  return (
    <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-2 rounded-2xl border bg-white p-3 text-sm">
      <select name="mode" className="rounded border px-2 py-1">
        <option value="full">Toplu kart güncelle</option>
        <option value="price">Toplu fiyat</option>
        <option value="category">Toplu kategori</option>
      </select>
      <input name="file" type="file" accept=".csv,.txt" />
      <button className="rounded bg-black px-3 py-1 text-white">Yükle</button>
      {msg && <span>{msg}</span>}
    </form>
  )
}
