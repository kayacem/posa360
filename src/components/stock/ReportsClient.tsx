'use client'

import { useEffect, useState } from 'react'

const KINDS = [
  ['value', 'Stok değeri'],
  ['abc', 'ABC analizi'],
  ['turnover', 'Devir / ölü stok'],
  ['waste', 'Fire / zayiat'],
  ['count-diff', 'Sayım farkı'],
  ['supplier', 'Tedarikçi performans'],
  ['ledger', 'Hareket föyü'],
]

function ReportTable({ data }: { data: unknown }) {
  if (!data || typeof data !== 'object') return null
  const rec = data as Record<string, unknown>
  const rows = (rec.rows || rec.counts) as Array<Record<string, unknown>> | undefined
  if (!Array.isArray(rows) || !rows.length) {
    return <p className="text-sm text-slate-500">Kayıt yok.</p>
  }
  const cols = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object')
  return (
    <div className="overflow-x-auto rounded-2xl border bg-white">
      {typeof rec.totalValue === 'number' && <p className="px-4 pt-3 text-sm">Toplam değer: {rec.totalValue}</p>}
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
          <tr>
            {cols.map((c) => (
              <th key={c} className="px-3 py-2">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t">
              {cols.map((c) => (
                <td key={c} className="px-3 py-1">
                  {String(row[c] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ReportsClient({
  warehouses,
  categories,
}: {
  warehouses: Array<{ id: string; name: string }>
  categories: Array<{ id: string; name: string }>
}) {
  const [kind, setKind] = useState('value')
  const [warehouseId, setWarehouseId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [data, setData] = useState<unknown>(null)
  const [lot, setLot] = useState('')
  const [recall, setRecall] = useState<unknown>(null)
  async function load() {
    const q = new URLSearchParams({ kind, warehouseId, from, to })
    const res = await fetch(`/api/stock/reports?${q}`)
    setData(await res.json())
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  async function lookupLot() {
    const res = await fetch(`/api/stock/recall?lot=${encodeURIComponent(lot)}`)
    setRecall(await res.json())
  }
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        <select className="rounded border px-2 py-2" value={kind} onChange={(e) => setKind(e.target.value)}>
          {KINDS.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <select className="rounded border px-2 py-2" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
          <option value="">Tüm depolar</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <select className="rounded border px-2 py-2" defaultValue="">
          <option value="">Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input type="date" className="rounded border px-2 py-2" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className="rounded border px-2 py-2" value={to} onChange={(e) => setTo(e.target.value)} />
        <button type="button" className="rounded bg-black px-3 py-2 text-white" onClick={load}>
          Çalıştır
        </button>
        <a className="rounded border px-3 py-2" href={`/api/stock/export?kind=${kind === 'ledger' ? 'moves' : 'balances'}`}>
          Excel/CSV
        </a>
        <button type="button" className="rounded border px-3 py-2" onClick={() => window.print()}>
          PDF / yazdır
        </button>
      </div>
      <div className="flex gap-2 text-sm">
        <input value={lot} onChange={(e) => setLot(e.target.value)} placeholder="Lot geri çağırma" className="rounded border px-2 py-2" />
        <button type="button" className="rounded border px-3 py-2" onClick={lookupLot}>
          Bu lot kime satıldı
        </button>
      </div>
      {recall != null && (
        <div className="rounded-2xl border bg-white p-3 text-sm">
          <h3 className="font-semibold">Geri çağırma</h3>
          <pre className="overflow-auto text-xs">{JSON.stringify(recall, null, 2)}</pre>
        </div>
      )}
      <ReportTable data={data} />
    </div>
  )
}
