'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export function CookieBanner() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    setOpen(!localStorage.getItem('posa_cookie'))
  }, [])
  if (!open) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white p-4 shadow-lg">
      <div className="container mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-700">
          Zorunlu çerezler sepet ve oturum için kullanılır. Analitik/reklam çerezleri için{' '}
          <Link href="/yasal/cerez" className="underline">
            çerez politikası
          </Link>
          .
        </p>
        <div className="flex gap-2">
          <button
            className="rounded-lg border px-3 py-2 text-sm"
            onClick={() => {
              localStorage.setItem('posa_cookie', 'essential')
              setOpen(false)
            }}
          >
            Sadece zorunlu
          </button>
          <button
            className="rounded-lg bg-black px-3 py-2 text-sm text-white"
            onClick={() => {
              localStorage.setItem('posa_cookie', 'all')
              setOpen(false)
            }}
          >
            Kabul et
          </button>
        </div>
      </div>
    </div>
  )
}
