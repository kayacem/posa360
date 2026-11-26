'use client'

import { useState } from 'react'
import Link from 'next/link'

export type ActivityRow = {
  id: string
  number: string
  title: string
  amount: string
  status: string
  tone: 'green' | 'amber' | 'red' | 'gray'
  date: string
}

const DOT = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-400',
  red: 'bg-red-500',
  gray: 'bg-neutral-400',
}

export function ActivityTable({ rows }: { rows: ActivityRow[] }) {
  const [query, setQuery] = useState('')
  const shown = rows.filter((row) =>
    `${row.number} ${row.title} ${row.status}`.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))
  )

  return (
    <section className="rounded-[28px] border border-black/5 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Son hareketler</h2>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ara"
          className="w-48 rounded-full border border-black/10 bg-neutral-50 px-4 py-2 text-sm outline-none"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-neutral-400">
            <tr>
              <th className="pb-3 font-medium">Sipariş</th>
              <th className="pb-3 font-medium">Müşteri</th>
              <th className="pb-3 font-medium">Tutar</th>
              <th className="pb-3 font-medium">Durum</th>
              <th className="pb-3 font-medium">Tarih</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.id} className="border-t border-black/5">
                <td className="py-3 font-medium">
                  <Link href={`/admin/orders/${row.id}`} className="hover:underline">{row.number}</Link>
                </td>
                <td className="py-3 text-neutral-600">{row.title}</td>
                <td className="py-3">{row.amount}</td>
                <td className="py-3">
                  <span className="inline-flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${DOT[row.tone]}`} />
                    {row.status}
                  </span>
                </td>
                <td className="py-3 text-neutral-500">{row.date}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-400">Kayıt yok</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
