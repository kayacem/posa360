'use client'

import { useState } from 'react'

export function CardEditor({
  product,
}: {
  product: {
    id: string
    name: string
    sku: string | null
    unit: string
    purchaseUnit: string
    salesUnit: string
    unitFactor: number
    unitConversions: string
    vatRate: number
    minStock: number
    maxStock: number | null
    safetyStock: number
    reorderPoint: number
    reorderQty: number
    costPrice: number | null
    price: number
    isActive: boolean
    serialTracked: boolean
    lotTracked: boolean
    expiryTracked: boolean
  }
}) {
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const conversions = String(fd.get('unitConversions') || '[]')
    const card = await fetch('/api/stock/card', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: product.id,
        name: fd.get('name'),
        sku: fd.get('sku'),
        unit: fd.get('unit'),
        purchaseUnit: fd.get('purchaseUnit'),
        salesUnit: fd.get('salesUnit'),
        unitFactor: Number(fd.get('unitFactor')),
        unitConversions: conversions,
        vatRate: Number(fd.get('vatRate')) / 100,
        minStock: Number(fd.get('minStock')),
        maxStock: fd.get('maxStock') ? Number(fd.get('maxStock')) : null,
        safetyStock: Number(fd.get('safetyStock')),
        reorderPoint: Number(fd.get('reorderPoint')),
        reorderQty: Number(fd.get('reorderQty')),
        costPrice: Number(fd.get('costPrice')),
        price: Number(fd.get('price')),
        isActive: fd.get('isActive') === 'on',
        serialTracked: fd.get('serialTracked') === 'on',
        lotTracked: fd.get('lotTracked') === 'on',
        expiryTracked: fd.get('expiryTracked') === 'on',
      }),
    })
    setMsg(card.ok ? 'Kaydedildi' : 'Hata')
  }
  return (
    <form onSubmit={submit} className="grid gap-2 rounded-2xl border bg-white p-4 sm:grid-cols-3 text-sm">
      <input name="name" defaultValue={product.name} className="rounded border px-2 py-1" />
      <input name="sku" defaultValue={product.sku || ''} placeholder="SKU" className="rounded border px-2 py-1" />
      <input name="price" type="number" step="0.01" defaultValue={product.price} placeholder="Satış" className="rounded border px-2 py-1" />
      <input name="costPrice" type="number" step="0.01" defaultValue={product.costPrice || 0} placeholder="Alış" className="rounded border px-2 py-1" />
      <input name="vatRate" type="number" defaultValue={Math.round(product.vatRate * 100)} placeholder="KDV %" className="rounded border px-2 py-1" />
      <input name="unit" defaultValue={product.unit} placeholder="Satış birimi" className="rounded border px-2 py-1" />
      <input name="purchaseUnit" defaultValue={product.purchaseUnit} placeholder="Alış birimi" className="rounded border px-2 py-1" />
      <input name="salesUnit" defaultValue={product.salesUnit} placeholder="Satış birimi" className="rounded border px-2 py-1" />
      <input name="unitFactor" type="number" step="0.01" defaultValue={product.unitFactor} placeholder="1 koli = ? adet" className="rounded border px-2 py-1" />
      <input name="unitConversions" defaultValue={product.unitConversions} placeholder='[{"from":"koli","to":"adet","factor":12}]' className="rounded border px-2 py-1 sm:col-span-3" />
      <input name="minStock" type="number" defaultValue={product.minStock} placeholder="Min" className="rounded border px-2 py-1" />
      <input name="maxStock" type="number" defaultValue={product.maxStock || ''} placeholder="Max" className="rounded border px-2 py-1" />
      <input name="safetyStock" type="number" defaultValue={product.safetyStock} placeholder="Emniyet" className="rounded border px-2 py-1" />
      <input name="reorderPoint" type="number" defaultValue={product.reorderPoint} placeholder="Yeniden sipariş noktası" className="rounded border px-2 py-1" />
      <input name="reorderQty" type="number" defaultValue={product.reorderQty} placeholder="Önerilen miktar" className="rounded border px-2 py-1" />
      <label className="flex items-center gap-2"><input type="checkbox" name="isActive" defaultChecked={product.isActive} /> Aktif</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="serialTracked" defaultChecked={product.serialTracked} /> Seri takibi</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="lotTracked" defaultChecked={product.lotTracked} /> Lot takibi</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="expiryTracked" defaultChecked={product.expiryTracked} /> SKT / FEFO</label>
      <button className="rounded bg-black px-3 py-2 text-white">Kartı kaydet</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
