'use client'

import { useRouter } from 'next/navigation'

export function CountPostButton({ id }: { id: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      className="mt-2 rounded bg-black px-3 py-1 text-xs text-white"
      onClick={async () => {
        await fetch('/api/stock/counts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'post', id }),
        })
        router.refresh()
      }}
    >
      Farkları onayla
    </button>
  )
}
