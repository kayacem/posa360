'use client'

import { useState } from 'react'

export function LabelPrinter({
  products,
}: {
  products: Array<{
    id: string
    name: string
    sku: string | null
    barcode: string | null
    codes: Array<{ code: string; kind: string }>
  }>
}) {
  const [svg, setSvg] = useState('')
  const [selected, setSelected] = useState(products[0]?.id || '')
  async function printKind(kind: string) {
    const res = await fetch('/api/stock/barcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: selected, kind }),
    })
    const data = await res.json()
    setSvg((kind === 'QR' ? data.qr : data.svg) || '')
  }
  const product = products.find((p) => p.id === selected)
  return (
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl border bg-white p-4 text-sm">
        <select className="w-full rounded border px-2 py-2" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.sku || ''} {p.name}
            </option>
          ))}
        </select>
        <ul className="mt-3">
          {product?.codes.map((c) => (
            <li key={c.code}>
              {c.kind}: {c.code}
            </li>
          ))}
          {product?.barcode && !product.codes.length && <li>Ana: {product.barcode}</li>}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="rounded border px-2 py-1" onClick={() => printKind('EAN13')}>
            EAN-13
          </button>
          <button type="button" className="rounded border px-2 py-1" onClick={() => printKind('INTERNAL')}>
            İç barkod
          </button>
          <button type="button" className="rounded border px-2 py-1" onClick={() => printKind('QR')}>
            QR
          </button>
          <button type="button" className="rounded bg-black px-3 py-1 text-white" onClick={() => window.print()}>
            Yazdır
          </button>
        </div>
      </div>
      <div className="label-sheet rounded-2xl border bg-white p-8" dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  )
}
