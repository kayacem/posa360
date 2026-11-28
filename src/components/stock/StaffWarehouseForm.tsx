'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function StaffWarehouseForm({
  userId,
  warehouses,
  current,
}: {
  userId: string
  warehouses: Array<{ id: string; name: string }>
  current: string[]
}) {
  const router = useRouter()
  const [ids, setIds] = useState<string[]>(current)
  return (
    <form
      className="mt-1 flex flex-wrap items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        await fetch('/api/merchant/staff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, warehouseIds: ids, updateScope: true }),
        })
        router.refresh()
      }}
    >
      {warehouses.map((w) => (
        <label key={w.id} className="text-xs">
          <input
            type="checkbox"
            checked={ids.includes(w.id)}
            onChange={() => setIds((xs) => (xs.includes(w.id) ? xs.filter((x) => x !== w.id) : [...xs, w.id]))}
          />{' '}
          {w.name}
        </label>
      ))}
      <button className="rounded border px-2 py-0.5 text-xs">Kaydet</button>
      <span className="hidden">{userId}</span>
    </form>
  )
}
