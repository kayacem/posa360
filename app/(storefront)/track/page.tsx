'use client'

import { useState } from 'react'
import Link from 'next/link'

type Track = {
  orderNumber: string
  status: string
  paymentStatus: string
  paymentMethod: string | null
  total: number
  items: Array<{ name: string; quantity: number; price: number; variant?: string | null }>
  shipments: Array<{ carrier: string; trackingNumber: string | null; status: string }>
  returns: Array<{ returnNumber: string; status: string }>
}

const LABELS: Record<string, string> = {
  PENDING: 'Beklemede',
  CONFIRMED: 'Onaylandı',
  PREPARING: 'Hazırlanıyor',
  SHIPPED: 'Kargolandı',
  DELIVERED: 'Teslim',
  CANCELLED: 'İptal',
  REFUNDED: 'İade',
}

export default function TrackPage() {
  const [orderNumber, setOrderNumber] = useState('')
  const [email, setEmail] = useState('')
  const [data, setData] = useState<Track | null>(null)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`)
    const json = await res.json()
    if (!res.ok) {
      setData(null)
      setError(json.error || 'Bulunamadı')
      return
    }
    setData(json)
  }

  return (
    <div className="container mx-auto max-w-xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">Sipariş takip</h1>
      <form onSubmit={submit} className="space-y-3 rounded-2xl border bg-white p-6">
        <input className="w-full rounded border px-3 py-2" placeholder="Sipariş no" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required />
        <input className="w-full rounded border px-3 py-2" type="email" placeholder="Siparişteki e-posta" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <button className="w-full rounded-lg bg-black py-2 text-white">Sorgula</button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
      {data && (
        <div className="mt-6 space-y-3 rounded-2xl border bg-white p-6 text-sm">
          <p className="text-lg font-semibold">{data.orderNumber}</p>
          <p>
            Durum: {LABELS[data.status] || data.status} · Ödeme: {data.paymentStatus}
          </p>
          <ul className="list-disc pl-5">
            {data.items.map((item, i) => (
              <li key={i}>
                {item.name} {item.variant ? `(${item.variant})` : ''} ×{item.quantity}
              </li>
            ))}
          </ul>
          {data.shipments.map((row, i) => (
            <p key={i}>
              Kargo: {row.carrier} · Takip: {row.trackingNumber || 'henüz yok'}
            </p>
          ))}
          {['PENDING', 'CONFIRMED'].includes(data.status) && (
            <p className="text-gray-500">İptal için hesabınızdan sipariş detayına gidin.</p>
          )}
          {data.status === 'DELIVERED' && (
            <Link href={`/account/returns/new?orderNumber=${data.orderNumber}`} className="inline-block underline">
              İade / cayma talebi
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
