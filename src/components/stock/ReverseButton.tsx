'use client'

import { useRouter } from 'next/navigation'

export function ReverseButton({ id }: { id: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      className="text-xs underline"
      onClick={async () => {
        await fetch('/api/stock/reverse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        })
        router.refresh()
      }}
    >
      Ters kayıt
    </button>
  )
}
