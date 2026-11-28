'use client'

import { useEffect, useRef, useState } from 'react'

type Product = { id: string; name: string; sku: string | null; barcode: string | null; unit: string }

const QUEUE_KEY = 'posa-stock-offline-queue'

function loadQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') as Array<Record<string, unknown>>
  } catch {
    return []
  }
}

export function MobileCount({
  warehouses,
  products,
}: {
  warehouses: Array<{ id: string; name: string }>
  products: Product[]
}) {
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id || '')
  const [code, setCode] = useState('')
  const [qty, setQty] = useState(1)
  const [kind, setKind] = useState('COUNT_PLUS')
  const [hit, setHit] = useState<Product | null>(null)
  const [queue, setQueue] = useState<Array<Record<string, unknown>>>([])
  const [msg, setMsg] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    setQueue(loadQueue())
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/stock-sw.js').catch(() => null)
    }
    const link = document.createElement('link')
    link.rel = 'manifest'
    link.href = '/stock-manifest.json'
    document.head.appendChild(link)
  }, [])

  async function lookup(value: string) {
    const local = products.find((p) => p.barcode === value || p.sku === value)
    if (local) {
      setHit(local)
      return local
    }
    const res = await fetch(`/api/stock/lookup?q=${encodeURIComponent(value)}`)
    const data = await res.json()
    const p = data.items?.[0] || data.product
    if (p) setHit(p)
    return p
  }

  async function enqueue() {
    const product = hit || (await lookup(code))
    if (!product) {
      setMsg('Ürün bulunamadı')
      return
    }
    const event = {
      clientId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: product.id,
      warehouseId,
      quantity: qty,
      kind,
      note: `mobil ${code}`,
    }
    if (navigator.onLine) {
      const res = await fetch('/api/stock/offline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: [event] }),
      })
      setMsg(res.ok ? 'Kaydedildi' : 'Sunucu hatası, kuyruğa alındı')
      if (!res.ok) {
        const next = [...loadQueue(), event]
        localStorage.setItem(QUEUE_KEY, JSON.stringify(next))
        setQueue(next)
      }
    } else {
      const next = [...loadQueue(), event]
      localStorage.setItem(QUEUE_KEY, JSON.stringify(next))
      setQueue(next)
      setMsg('Çevrimdışı — kuyruğa alındı')
    }
    setCode('')
  }

  async function syncQueue() {
    const events = loadQueue()
    if (!events.length) return
    const res = await fetch('/api/stock/offline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events }),
    })
    const data = await res.json()
    const remain = events.filter((_, i) => data.results?.[i]?.ok === false)
    localStorage.setItem(QUEUE_KEY, JSON.stringify(remain))
    setQueue(remain)
    setMsg(`${events.length - remain.length} senkron, ${remain.length} bekliyor`)
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      if (videoRef.current) videoRef.current.srcObject = stream
      const Detector = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector
      if (!Detector || !videoRef.current) return
      const det = new Detector({ formats: ['ean_13', 'ean_8', 'code_128', 'qr_code'] })
      const tick = async () => {
        if (!videoRef.current) return
        const codes = await det.detect(videoRef.current).catch(() => [])
        if (codes[0]?.rawValue) {
          setCode(codes[0].rawValue)
          lookup(codes[0].rawValue)
        }
        requestAnimationFrame(tick)
      }
      tick()
    } catch {
      setMsg('Kamera izni yok — barkodu yazın')
    }
  }

  return (
    <div className="mt-4 space-y-3 rounded-2xl border bg-white p-4 text-sm">
      <select className="w-full rounded border px-2 py-3" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
      <select className="w-full rounded border px-2 py-3" value={kind} onChange={(e) => setKind(e.target.value)}>
        <option value="COUNT_PLUS">Sayım fazlası / kabul</option>
        <option value="COUNT_MINUS">Sayım eksiği</option>
        <option value="PURCHASE">Mal kabul</option>
        <option value="WASTE">Fire</option>
      </select>
      <input
        className="w-full rounded border px-3 py-3 text-lg"
        placeholder="Barkod / SKU"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onBlur={() => code && lookup(code)}
      />
      <input type="number" className="w-full rounded border px-3 py-3" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
      {hit && <p className="font-medium">{hit.name}</p>}
      <div className="flex gap-2">
        <button type="button" className="flex-1 rounded bg-black py-3 text-white" onClick={enqueue}>
          Kaydet
        </button>
        <button type="button" className="rounded border px-3" onClick={startCamera}>
          Kamera
        </button>
        <button type="button" className="rounded border px-3" onClick={syncQueue}>
          Senkron ({queue.length})
        </button>
      </div>
      <video ref={videoRef} autoPlay playsInline className="w-full rounded bg-black" />
      {msg && <p>{msg}</p>}
    </div>
  )
}
