'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

const NEXT: Record<string, Array<[string, string]>> = {
  DRAFT: [
    ['APPROVED', 'Onayla'],
    ['CANCELLED', 'İptal'],
  ],
  APPROVED: [
    ['SENT', 'Sipariş verildi'],
    ['CANCELLED', 'İptal'],
  ],
  SENT: [['PARTIAL', 'Kısmi teslim işaretle']],
  PARTIAL: [['COMPLETED', 'Tamamla']],
}

export function PurchaseActions({
  id,
  status,
  lines,
}: {
  id: string
  status: string
  lines: Array<{ id: string; name: string; remaining: number }>
}) {
  const router = useRouter()
  const [received, setReceived] = useState<Record<string, number>>(
    Object.fromEntries(lines.map((l) => [l.id, l.remaining]))
  )
  const [damaged, setDamaged] = useState<Record<string, number>>({})
  async function statusTo(next: string) {
    await fetch('/api/stock/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'status', id, status: next }),
    })
    router.refresh()
  }
  async function receive() {
    await fetch('/api/stock/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'receive', id, received, damaged }),
    })
    router.refresh()
  }
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-2">
        {(NEXT[status] || []).map(([s, label]) => (
          <button key={s} type="button" className="rounded border px-2 py-1 text-xs" onClick={() => statusTo(s)}>
            {label}
          </button>
        ))}
      </div>
      {['SENT', 'PARTIAL', 'APPROVED'].includes(status) && (
        <div className="rounded-lg bg-slate-50 p-2">
          {lines.map((l) => (
            <div key={l.id} className="mb-1 flex items-center gap-2">
              <span className="flex-1">
                {l.name} (kalan {l.remaining})
              </span>
              <input
                type="number"
                className="w-16 rounded border px-1"
                value={received[l.id] || 0}
                onChange={(e) => setReceived((x) => ({ ...x, [l.id]: Number(e.target.value) }))}
              />
              <input
                type="number"
                className="w-16 rounded border px-1"
                placeholder="hasar"
                value={damaged[l.id] || 0}
                onChange={(e) => setDamaged((x) => ({ ...x, [l.id]: Number(e.target.value) }))}
              />
            </div>
          ))}
          <button type="button" className="rounded bg-black px-2 py-1 text-xs text-white" onClick={receive}>
            Mal kabul
          </button>
        </div>
      )}
    </div>
  )
}
