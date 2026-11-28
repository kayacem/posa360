'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CARRIERS } from '@/lib/shipping-providers'

export function ShipOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [carrier, setCarrier] = useState('yurtici')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  async function ship() {
    setLoading(true)
    const res = await fetch(`/api/orders/${orderId}/shipment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ carrier }),
    })
    const data = await res.json()
    setMsg(res.ok ? `Takip: ${data.trackingNumber}` : data.error || 'Hata')
    setLoading(false)
    if (res.ok) router.refresh()
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <select className="rounded border px-2 py-1 text-sm" value={carrier} onChange={(e) => setCarrier(e.target.value)}>
        {CARRIERS.map((row) => (
          <option key={row.id} value={row.id}>
            {row.name}
          </option>
        ))}
      </select>
      <button type="button" onClick={ship} disabled={loading} className="rounded bg-black px-3 py-1 text-sm text-white">
        {loading ? 'Etiket…' : 'Etiket bas / kargola'}
      </button>
      {msg && <span className="text-xs text-slate-500">{msg}</span>}
    </div>
  )
}
