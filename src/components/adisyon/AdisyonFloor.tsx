'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { adisyonApi, adisyonSession, money } from '@/lib/adisyon-client'

type MenuItem = {
  id: number
  name: string
  price: number | string
  imageUrl?: string | null
  isAvailable?: boolean
  variants?: Array<{ id: number; name: string; price: number | string }>
}
type Category = { id: number; name: string; menuItems?: MenuItem[]; parentId?: number | null }
type OrderItem = {
  id: number
  quantity: number
  unitPrice: number | string
  note?: string | null
  kitchenStatus?: string
  menuItem?: { name?: string }
}
type OpenOrder = {
  id: number
  status: string
  guestCount?: number
  discountAmount?: number | string
  items?: OrderItem[]
  payments?: Array<{ amount: number | string; method: string }>
  openedAt?: string
}
type Table = {
  id: number
  name: string
  zone: string
  status: string
  occupiedMinutes?: number | null
  orders?: OpenOrder[]
  waiterCalls?: Array<{ id: number }>
}

function tableTone(table: Table) {
  if (table.waiterCalls?.length) return 'border-rose-500 bg-rose-50'
  const open = table.orders?.find((o) => o.status === 'open')
  if (table.status === 'bill_requested' || (open && Number(open.payments?.length) > 0)) return 'border-amber-500 bg-amber-50'
  if (open || table.status === 'occupied') return 'border-emerald-500 bg-emerald-50'
  if (table.status === 'reserved') return 'border-sky-500 bg-sky-50'
  return 'border-slate-200 bg-white'
}

function orderTotal(order?: OpenOrder | null) {
  if (!order) return 0
  const items = (order.items || []).reduce((s, i) => s + Number(i.quantity) * Number(i.unitPrice), 0)
  const paid = (order.payments || []).reduce((s, p) => s + Number(p.amount), 0)
  const discount = Number(order.discountAmount || 0)
  return Math.max(0, items - discount - paid)
}

export function AdisyonFloor() {
  const [tables, setTables] = useState<Table[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [session, setSession] = useState<{ adminPin: string; qrMenuUrl: string; name: string } | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [order, setOrder] = useState<OpenOrder | null>(null)
  const [zone, setZone] = useState<string>('Tümü')
  const [catId, setCatId] = useState<number | null>(null)
  const [q, setQ] = useState('')
  const [pin, setPin] = useState('')
  const [staffName, setStaffName] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [dash, setDash] = useState<{ todayRevenue?: number; openOrders?: number; occupiedTables?: number; pendingCalls?: number } | null>(null)

  const loadTables = useCallback(async () => {
    const rows = await adisyonApi<Table[]>('/tables')
    setTables(Array.isArray(rows) ? rows : [])
  }, [])

  const refreshOrder = useCallback(async (id: number) => {
    const row = await adisyonApi<OpenOrder>(`/orders/${id}`)
    setOrder(row)
  }, [])

  const boot = useCallback(async () => {
    try {
      const [sess, cats, d] = await Promise.all([
        adisyonSession(),
        adisyonApi<Category[]>('/menu/categories'),
        adisyonApi<Record<string, unknown>>('/panel/dashboard').catch(() => null),
      ])
      setSession(sess)
      setCategories(Array.isArray(cats) ? cats : [])
      if (d) {
        setDash({
          todayRevenue: Number(d.todayRevenue ?? d.todayTotal ?? 0),
          openOrders: Number(d.openOrders ?? 0),
          occupiedTables: Number(d.occupiedTables ?? 0),
          pendingCalls: Number(d.pendingCalls ?? 0),
        })
      }
      await loadTables()
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Yüklenemedi')
    }
  }, [loadTables])

  useEffect(() => {
    boot()
    const t = setInterval(() => {
      loadTables().catch(() => undefined)
    }, 4000)
    return () => clearInterval(t)
  }, [boot, loadTables])

  const zones = useMemo(() => {
    const set = new Set(tables.map((t) => t.zone || 'Salon'))
    return ['Tümü', ...Array.from(set)]
  }, [tables])

  const visible = tables.filter((t) => zone === 'Tümü' || t.zone === zone)
  const selected = tables.find((t) => t.id === selectedId) || null
  const items = useMemo(() => {
    const all = categories.flatMap((c) => (c.menuItems || []).map((i) => ({ ...i, categoryId: c.id, categoryName: c.name })))
    return all.filter((i) => {
      if (i.isAvailable === false) return false
      if (catId && i.categoryId !== catId) return false
      if (q && !i.name.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR'))) return false
      return true
    })
  }, [categories, catId, q])

  async function openTable(table: Table) {
    setMsg('')
    setSelectedId(table.id)
    const existing = table.orders?.find((o) => o.status === 'open')
    if (existing) {
      await refreshOrder(existing.id)
      return
    }
    setBusy(true)
    try {
      const created = await adisyonApi<OpenOrder>('/orders/open', {
        method: 'POST',
        body: JSON.stringify({ tableId: table.id, source: 'panel', guestCount: 1 }),
      })
      setOrder(created)
      await loadTables()
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Masa açılamadı')
    } finally {
      setBusy(false)
    }
  }

  async function addItem(item: MenuItem) {
    if (!order) return
    setBusy(true)
    try {
      const variant = item.variants?.[0]
      await adisyonApi(`/orders/${order.id}/items`, {
        method: 'POST',
        body: JSON.stringify({
          items: [{ menuItemId: item.id, quantity: 1, variantId: variant?.id }],
        }),
      })
      await refreshOrder(order.id)
      await loadTables()
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Ürün eklenemedi')
    } finally {
      setBusy(false)
    }
  }

  async function pay(method: 'cash' | 'card') {
    if (!order) return
    const due = orderTotal(order)
    if (due <= 0) {
      await adisyonApi(`/orders/${order.id}/close`, { method: 'POST', body: '{}' })
      setOrder(null)
      setSelectedId(null)
      await loadTables()
      return
    }
    setBusy(true)
    try {
      await adisyonApi(`/orders/${order.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ amount: due, method, closeOrder: true }),
      })
      setOrder(null)
      setSelectedId(null)
      await loadTables()
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Tahsilat başarısız')
    } finally {
      setBusy(false)
    }
  }

  async function cancelOrder() {
    if (!order) return
    if (!confirm('Adisyon iptal edilsin mi?')) return
    await adisyonApi(`/orders/${order.id}/cancel`, { method: 'POST', body: '{}' })
    setOrder(null)
    setSelectedId(null)
    await loadTables()
  }

  async function setDiscount() {
    if (!order) return
    const raw = prompt('İndirim tutarı (₺)', String(order.discountAmount || 0))
    if (raw == null) return
    await adisyonApi(`/orders/${order.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ discountAmount: Number(raw) || 0 }),
    })
    await refreshOrder(order.id)
  }

  async function loginPin() {
    setBusy(true)
    try {
      const res = await fetch('/api/adisyon/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'PIN hatalı')
      setStaffName(data.user?.name || 'Personel')
      setPin('')
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'PIN hatalı')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Salon</h1>
          <p className="text-sm text-slate-500">
            {session?.name || 'Adisyon'} · Posa altyapısı · yönetici PIN {session?.adminPin || '—'}
            {staffName ? ` · ${staffName}` : ''}
          </p>
        </div>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            loginPin()
          }}
        >
          <input
            className="w-24 rounded-lg border px-2 py-1.5 text-sm"
            inputMode="numeric"
            maxLength={6}
            placeholder="PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <button className="rounded-lg border bg-white px-3 py-1.5 text-sm" disabled={busy}>
            Personel
          </button>
        </form>
      </div>

      {msg && <p className="mt-2 text-sm text-rose-600">{msg}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {[
          ['Bugün', money(dash?.todayRevenue || 0)],
          ['Açık adisyon', String(dash?.openOrders ?? tables.filter((t) => t.orders?.some((o) => o.status === 'open')).length)],
          ['Dolu masa', String(dash?.occupiedTables ?? tables.filter((t) => t.status === 'occupied' || t.orders?.length).length)],
          ['Garson çağrı', String(dash?.pendingCalls ?? tables.filter((t) => t.waiterCalls?.length).length)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-4">
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-1 text-xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto">
        {zones.map((z) => (
          <button
            key={z}
            onClick={() => setZone(z)}
            className={`shrink-0 rounded-full px-3 py-1 text-sm ${zone === z ? 'bg-neutral-950 text-white' : 'border bg-white'}`}
          >
            {z}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((table) => {
          const open = table.orders?.find((o) => o.status === 'open')
          return (
            <button
              key={table.id}
              onClick={() => openTable(table)}
              className={`rounded-2xl border p-4 text-left ${tableTone(table)} ${selectedId === table.id ? 'ring-2 ring-neutral-950' : ''}`}
            >
              <div className="flex items-start justify-between">
                <p className="font-semibold">{table.name}</p>
                <span className="text-xs text-slate-500">{table.zone}</span>
              </div>
              <p className="mt-2 text-sm">
                {open ? money(orderTotal(open) + (open.payments || []).reduce((s, p) => s + Number(p.amount), 0)) : 'Boş'}
              </p>
              <p className="text-xs text-slate-500">
                {open ? `${open.items?.length || 0} kalem · ${table.occupiedMinutes ?? 0} dk` : table.status}
                {table.waiterCalls?.length ? ' · çağrı' : ''}
              </p>
            </button>
          )
        })}
      </div>

      {selected && order && (
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_360px]">
          <section className="rounded-2xl border bg-white p-4">
            <div className="flex flex-wrap gap-2">
              <button
                className={`rounded-full px-3 py-1 text-sm ${catId == null ? 'bg-neutral-950 text-white' : 'border'}`}
                onClick={() => setCatId(null)}
              >
                Tümü
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  className={`rounded-full px-3 py-1 text-sm ${catId === c.id ? 'bg-neutral-950 text-white' : 'border'}`}
                  onClick={() => setCatId(c.id)}
                >
                  {c.name}
                </button>
              ))}
              <input
                className="ml-auto rounded-lg border px-2 py-1 text-sm"
                placeholder="Ara"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  disabled={busy}
                  onClick={() => addItem(item)}
                  className="rounded-xl border p-3 text-left hover:bg-slate-50"
                >
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-slate-500">{money(Number(item.price))}</p>
                </button>
              ))}
              {items.length === 0 && <p className="col-span-full text-sm text-slate-500">Menü boş. Ayarlar → katalogdan aktar.</p>}
            </div>
          </section>
          <aside className="rounded-2xl border bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                {selected.zone} · {selected.name}
              </h2>
              <button
                className="text-sm underline"
                onClick={() => {
                  setSelectedId(null)
                  setOrder(null)
                }}
              >
                Kapat
              </button>
            </div>
            <ul className="mt-3 divide-y text-sm">
              {(order.items || []).map((line) => (
                <li key={line.id} className="flex items-center justify-between py-2">
                  <span>
                    {line.quantity}× {line.menuItem?.name || 'Kalem'}
                    {line.note ? ` · ${line.note}` : ''}
                  </span>
                  <span>{money(Number(line.quantity) * Number(line.unitPrice))}</span>
                </li>
              ))}
              {(order.items || []).length === 0 && <li className="py-6 text-slate-500">Henüz ürün yok</li>}
            </ul>
            <p className="mt-3 flex justify-between text-sm">
              <span>İndirim</span>
              <button className="underline" onClick={setDiscount}>
                {money(Number(order.discountAmount || 0))}
              </button>
            </p>
            <p className="mt-1 flex justify-between text-lg font-bold">
              <span>Kalan</span>
              <span>{money(orderTotal(order))}</span>
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button disabled={busy} onClick={() => pay('cash')} className="rounded-xl bg-neutral-950 py-2 text-white">
                Nakit
              </button>
              <button disabled={busy} onClick={() => pay('card')} className="rounded-xl border py-2">
                Kart
              </button>
              <button disabled={busy} onClick={cancelOrder} className="col-span-2 rounded-xl border py-2 text-rose-600">
                İptal
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
