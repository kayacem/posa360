'use client'

import { useRouter } from 'next/navigation'

export function TransferAction({ id, action, label }: { id: string; action: 'ship' | 'receive'; label: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      className="mt-2 rounded border px-2 py-1 text-xs"
      onClick={async () => {
        await fetch('/api/stock/transfers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, action }),
        })
        router.refresh()
      }}
    >
      {label}
    </button>
  )
}
