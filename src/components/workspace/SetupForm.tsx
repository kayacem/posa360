'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function SetupForm({
  name,
  primaryColor,
}: {
  name: string
  primaryColor: string
}) {
  const router = useRouter()
  const [storeName, setStoreName] = useState(name)
  const [color, setColor] = useState(primaryColor || '#16131f')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/merchant/branding', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: storeName, primaryColor: color, secondaryColor: '#ffffff' }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error || 'Kaydedilemedi')
      setLoading(false)
      return
    }
    router.push('/admin')
    router.refresh()
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-lg space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">İşletme adı</label>
        <input required value={storeName} onChange={(e) => setStoreName(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Ana renk</label>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20 rounded-lg border" />
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="rounded-xl bg-neutral-950 px-4 py-2 text-sm font-semibold text-white">
        {loading ? 'Kaydediliyor…' : 'Kurulumu bitir'}
      </button>
    </form>
  )
}
