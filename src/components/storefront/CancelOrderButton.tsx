'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  async function cancel() {
    setLoading(true)
    const res = await fetch(`/api/orders/${orderId}/cancel`, { method: 'POST' })
    if (res.ok) router.refresh()
    setLoading(false)
  }
  return (
    <button onClick={cancel} disabled={loading} className="mt-4 rounded border border-red-300 px-3 py-2 text-sm text-red-700">
      {loading ? 'İptal…' : 'Siparişi iptal et'}
    </button>
  )
}
