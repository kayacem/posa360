'use client'

import { useState } from 'react'

export function FavoriteButton({ productId }: { productId: string }) {
  const [on, setOn] = useState(false)
  async function toggle() {
    const res = await fetch('/api/customer/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    })
    if (res.status === 401) {
      window.location.href = '/login'
      return
    }
    const data = await res.json()
    setOn(Boolean(data.favorited))
  }
  return (
    <button type="button" onClick={toggle} className="rounded-full border px-3 py-1 text-sm" aria-label="Favori">
      {on ? '♥ Favoride' : '♡ Favori'}
    </button>
  )
}
