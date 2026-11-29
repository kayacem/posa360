'use client'

import { useCallback, useEffect, useState } from 'react'
import { adisyonApi, money } from '@/lib/adisyon-client'

type Item = {
  id: number
  name: string
  price: number | string
  isAvailable: boolean
  sku?: string | null
  category?: { name?: string }
}
type Category = { id: number; name: string }

export function AdisyonMenu() {
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [price, setPrice] = useState('0')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [catName, setCatName] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const [cats, list] = await Promise.all([
      adisyonApi<Category[]>('/menu/categories'),
      adisyonApi<Item[]>('/menu/items'),
    ])
    setCategories(Array.isArray(cats) ? cats : [])
    setItems(Array.isArray(list) ? list : [])
    if (!categoryId && Array.isArray(cats) && cats[0]) setCategoryId(cats[0].id)
  }, [categoryId])

  useEffect(() => {
    load().catch((e) => setMsg(e.message))
  }, [load])

  async function addCategory(e: React.FormEvent) {
    e.preventDefault()
    await adisyonApi('/menu/categories', { method: 'POST', body: JSON.stringify({ name: catName }) })
    setCatName('')
    await load()
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault()
    if (!categoryId) return
    await adisyonApi('/menu/items', {
      method: 'POST',
      body: JSON.stringify({ categoryId, name, price: Number(price), isAvailable: true }),
    })
    setName('')
    setPrice('0')
    await load()
  }

  async function toggle(item: Item) {
    await adisyonApi(`/menu/items/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    })
    await load()
  }

  async function syncFromStock() {
    setMsg('Stok kartları çekiliyor…')
    const res = await fetch('/api/adisyon/sync-menu', { method: 'POST' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setMsg(data.error || 'Senkron olmadı')
      return
    }
    setMsg(`${data.synced || 0} ürün stok.posa kartlarından menüye alındı`)
    await load()
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Menü</h1>
          <p className="text-sm text-slate-500">Adisyon menüsü · stok.posa kartlarıyla bağlı</p>
        </div>
        <button type="button" onClick={syncFromStock} className="rounded-full bg-neutral-950 px-4 py-2 text-sm text-white">
          stok.posa’dan çek
        </button>
      </div>
      {msg && <p className="mt-2 text-sm text-rose-600">{msg}</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <form onSubmit={addCategory} className="rounded-2xl border bg-white p-4">
          <h2 className="font-semibold">Kategori</h2>
          <input className="mt-3 w-full rounded-lg border px-3 py-2" value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="İçecekler" />
          <button className="mt-3 rounded-lg bg-neutral-950 px-3 py-2 text-white">Ekle</button>
        </form>
        <form onSubmit={addItem} className="rounded-2xl border bg-white p-4">
          <h2 className="font-semibold">Ürün</h2>
          <select className="mt-3 w-full rounded-lg border px-3 py-2" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input className="mt-2 w-full rounded-lg border px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} placeholder="Çay" />
          <input className="mt-2 w-full rounded-lg border px-3 py-2" value={price} onChange={(e) => setPrice(e.target.value)} type="number" step="0.01" />
          <button className="mt-3 rounded-lg bg-neutral-950 px-3 py-2 text-white">Ürün ekle</button>
        </form>
      </div>
      <ul className="mt-6 divide-y rounded-2xl border bg-white">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>
              {item.name} · {item.category?.name} · {money(Number(item.price))}
            </span>
            <button className="underline" onClick={() => toggle(item)}>
              {item.isAvailable ? 'Satışta' : 'Kapalı'}
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="px-4 py-6 text-slate-500">Menü boş</li>}
      </ul>
    </div>
  )
}
