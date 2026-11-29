'use client'

import { useEffect, useState } from 'react'
import { adisyonApi, adisyonSession } from '@/lib/adisyon-client'

type Table = { id: number; name: string; zone: string; qrToken: string }

export function AdisyonQr() {
  const [url, setUrl] = useState('')
  const [publicUrl, setPublicUrl] = useState('')
  const [tables, setTables] = useState<Table[]>([])
  const [msg, setMsg] = useState('')

  useEffect(() => {
    Promise.all([adisyonSession(), adisyonApi<Table[]>('/tables')])
      .then(([s, t]) => {
        setUrl(s.qrMenuUrl)
        setPublicUrl(s.publicUrl)
        setTables(Array.isArray(t) ? t : [])
      })
      .catch((e) => setMsg(e.message))
  }, [])

  return (
    <div>
      <h1 className="text-2xl font-bold">QR menü</h1>
      <p className="text-sm text-slate-500">Müşteri posaadisyon.com üzerinden sipariş verir</p>
      {msg && <p className="mt-2 text-sm text-rose-600">{msg}</p>}
      {url && (
        <p className="mt-4">
          Genel menü:{' '}
          <a className="underline" href={url} target="_blank" rel="noreferrer">
            {url}
          </a>
        </p>
      )}
      <ul className="mt-6 divide-y rounded-2xl border bg-white">
        {tables.map((t) => {
          const href = `${publicUrl}/m/${t.qrToken}`
          return (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span>
                {t.zone} · {t.name}
              </span>
              <a className="underline" href={href} target="_blank" rel="noreferrer">
                {href}
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
