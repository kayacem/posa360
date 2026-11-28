'use client'

import { useRouter } from 'next/navigation'

export function AlertActions() {
  const router = useRouter()
  return (
    <button
      type="button"
      className="mt-3 rounded border px-3 py-2 text-sm"
      onClick={async () => {
        await fetch('/api/stock/alerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ all: true }),
        })
        router.refresh()
      }}
    >
      Tümünü okundu işaretle
    </button>
  )
}
