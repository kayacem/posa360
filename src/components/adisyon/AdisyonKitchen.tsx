'use client'

import { useCallback, useEffect, useState } from 'react'
import { adisyonApi } from '@/lib/adisyon-client'

type KitchenItem = {
  id: number
  quantity: number
  note?: string | null
  kitchenStatus: string
  createdAt?: string
  menuItem?: { name?: string }
  order?: { table?: { name?: string; zone?: string } }
}

const NEXT: Record<string, string> = {
  pending: 'preparing',
  preparing: 'ready',
  ready: 'served',
}

const LABEL: Record<string, string> = {
  pending: 'Bekliyor',
  preparing: 'Hazırlanıyor',
  ready: 'Hazır',
  served: 'Servis',
}

export function AdisyonKitchen() {
  const [items, setItems] = useState<KitchenItem[]>([])
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    try {
      const rows = await adisyonApi<KitchenItem[]>('/orders/kitchen')
      setItems(Array.isArray(rows) ? rows : [])
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Mutfak yüklenemedi')
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 3000)
    return () => clearInterval(t)
  }, [load])

  async function bump(item: KitchenItem) {
    const status = NEXT[item.kitchenStatus]
    if (!status) return
    await adisyonApi(`/orders/items/${item.id}/kitchen`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    await load()
  }

  const cols = ['pending', 'preparing', 'ready'] as const

  return (
    <div>
      <h1 className="text-2xl font-bold">Mutfak</h1>
      <p className="text-sm text-slate-500">Posa mutfak kuyruğu · 3 sn yenilenir</p>
      {msg && <p className="mt-2 text-sm text-rose-600">{msg}</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {cols.map((col) => (
          <section key={col} className="rounded-2xl border bg-white p-4">
            <h2 className="font-semibold">
              {LABEL[col]} · {items.filter((i) => i.kitchenStatus === col).length}
            </h2>
            <ul className="mt-3 space-y-2">
              {items
                .filter((i) => i.kitchenStatus === col)
                .map((item) => (
                  <li key={item.id} className="rounded-xl border p-3">
                    <p className="font-medium">
                      {item.quantity}× {item.menuItem?.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.order?.table?.zone} · {item.order?.table?.name}
                      {item.note ? ` · ${item.note}` : ''}
                    </p>
                    <button className="mt-2 text-sm underline" onClick={() => bump(item)}>
                      {LABEL[NEXT[item.kitchenStatus]] || 'İlerlet'}
                    </button>
                  </li>
                ))}
              {items.filter((i) => i.kitchenStatus === col).length === 0 && (
                <p className="text-sm text-slate-500">Boş</p>
              )}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
