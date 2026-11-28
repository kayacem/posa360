'use client'

import { useState } from 'react'

export function TwoFactorForm({ enabled }: { enabled: boolean }) {
  const [otpauth, setOtpauth] = useState('')
  const [token, setToken] = useState('')
  const [msg, setMsg] = useState('')

  async function start() {
    const res = await fetch('/api/admin/2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'start' }),
    })
    const data = await res.json()
    setOtpauth(data.otpauth || '')
  }

  async function confirm() {
    const res = await fetch('/api/admin/2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'confirm', token }),
    })
    setMsg(res.ok ? '2FA açıldı' : 'Kod hatalı')
  }

  return (
    <div className="rounded-2xl border bg-white p-5">
      <h2 className="font-semibold">Yönetici 2FA</h2>
      <p className="mt-1 text-sm text-slate-500">Durum: {enabled ? 'açık' : 'kapalı'}</p>
      <button type="button" onClick={start} className="mt-3 rounded border px-3 py-1 text-sm">
        Anahtar üret
      </button>
      {otpauth && <p className="mt-2 break-all text-xs">{otpauth}</p>}
      <div className="mt-3 flex gap-2">
        <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="6 haneli kod" className="rounded border px-2 py-1" />
        <button type="button" onClick={confirm} className="rounded bg-black px-3 py-1 text-sm text-white">
          Doğrula
        </button>
      </div>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
    </div>
  )
}
