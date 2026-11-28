'use client'

import { useState } from 'react'

export function ReviewForm({ productId }: { productId: string }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, rating, comment }),
    })
    if (res.status === 401) {
      window.location.href = '/login'
      return
    }
    const data = await res.json()
    setMsg(data.pending ? 'Yorumunuz onay sonrası yayınlanır.' : 'Yorum kaydedildi.')
    setComment('')
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-2">
      <p className="text-sm font-semibold">Yorum yaz</p>
      <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="rounded border px-2 py-1 text-sm">
        {[5, 4, 3, 2, 1].map((n) => (
          <option key={n} value={n}>
            {n} yıldız
          </option>
        ))}
      </select>
      <textarea
        required
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="w-full rounded border px-3 py-2 text-sm"
        rows={3}
      />
      <button className="rounded bg-black px-4 py-2 text-sm text-white">Gönder</button>
      {msg && <p className="text-xs text-gray-500">{msg}</p>}
    </form>
  )
}
