'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function AccForm({
  url,
  body,
  label,
  className,
  children,
}: {
  url: string
  body?: Record<string, unknown>
  label: string
  className?: string
  children?: React.ReactNode
}) {
  const router = useRouter()
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const extra = Object.fromEntries(fd.entries())
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, ...extra }),
    })
    const data = await res.json()
    setMsg(res.ok ? 'Kaydedildi' : data.error || 'Hata')
    if (res.ok) router.refresh()
  }
  return (
    <form onSubmit={submit} className={className || 'mt-4 grid gap-2 rounded-2xl border bg-white p-4 text-sm sm:grid-cols-3'}>
      {children}
      <button className="rounded bg-black px-3 py-2 text-white">{label}</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}

export function AccButton({ url, body, label }: { url: string; body: Record<string, unknown>; label: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      className="rounded border px-2 py-1 text-xs"
      onClick={async () => {
        await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        router.refresh()
      }}
    >
      {label}
    </button>
  )
}
