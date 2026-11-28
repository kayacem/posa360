'use client'

import { useState } from 'react'

export function BarcodePanel({
  productId,
  barcodes,
  sku,
}: {
  productId: string
  barcodes: Array<{ id: string; code: string; kind: string }>
  sku: string
}) {
  const [svg, setSvg] = useState('')
  const [qr, setQr] = useState('')
  async function create(kind: string) {
    const res = await fetch('/api/stock/barcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, kind }),
    })
    const data = await res.json()
    setSvg(data.svg || '')
    setQr(data.qr || '')
  }
  return (
    <section className="rounded-2xl border bg-white p-4 text-sm">
      <h2 className="font-semibold">Barkodlar</h2>
      <ul className="mt-2">
        {barcodes.map((b) => (
          <li key={b.id}>
            {b.kind}: {b.code}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <button type="button" className="rounded border px-2 py-1" onClick={() => create('EAN13')}>
          EAN-13 üret
        </button>
        <button type="button" className="rounded border px-2 py-1" onClick={() => create('INTERNAL')}>
          İç barkod
        </button>
        <button type="button" className="rounded border px-2 py-1" onClick={() => create('QR')}>
          QR
        </button>
        <button type="button" className="rounded border px-2 py-1" onClick={() => window.print()}>
          Yazdır
        </button>
      </div>
      {svg && <div className="mt-3" dangerouslySetInnerHTML={{ __html: svg }} />}
      {qr && <div className="mt-3" dangerouslySetInnerHTML={{ __html: qr }} />}
      <p className="mt-2 text-xs text-slate-500">SKU: {sku}. Zebra/etiket yazıcı için bu SVG yazdırılır.</p>
    </section>
  )
}
