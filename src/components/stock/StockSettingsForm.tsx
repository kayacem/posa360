'use client'

import { useState } from 'react'

export function StockSettingsForm({
  setting,
  connections,
}: {
  setting: {
    costingMethod: string
    allowNegative: boolean
    deadStockDays: number
    notifyEmail: string
    telegramChatId: string
    whatsappTo: string
  }
  connections: Array<{ id: string; channel: string; lastSyncAt: string | null }>
}) {
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const res = await fetch('/api/stock/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        costingMethod: fd.get('costingMethod'),
        allowNegative: fd.get('allowNegative') === 'on',
        deadStockDays: Number(fd.get('deadStockDays')),
        notifyEmail: fd.get('notifyEmail'),
        telegramChatId: fd.get('telegramChatId'),
        whatsappTo: fd.get('whatsappTo'),
      }),
    })
    setMsg(res.ok ? 'Kaydedildi' : 'Hata')
  }
  async function sync() {
    const res = await fetch('/api/stock/sync', { method: 'POST' })
    setMsg(res.ok ? 'Pazaryeri stok kuyruğa alındı' : 'Senkron hatası')
  }
  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-2 text-sm">
        <label>
          Maliyet yöntemi
          <select name="costingMethod" defaultValue={setting.costingMethod} className="mt-1 w-full rounded border px-2 py-2">
            <option value="AVERAGE">Ağırlıklı ortalama</option>
            <option value="FIFO">FIFO / FEFO</option>
            <option value="LIFO">LIFO</option>
          </select>
        </label>
        <label>
          Ölü stok (gün)
          <input name="deadStockDays" type="number" defaultValue={setting.deadStockDays} className="mt-1 w-full rounded border px-2 py-2" />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="allowNegative" defaultChecked={setting.allowNegative} /> Negatif stoğa izin ver
        </label>
        <input name="notifyEmail" defaultValue={setting.notifyEmail} placeholder="Uyarı e-posta" className="rounded border px-2 py-2" />
        <input name="telegramChatId" defaultValue={setting.telegramChatId} placeholder="Telegram botToken|chatId" className="rounded border px-2 py-2" />
        <input name="whatsappTo" defaultValue={setting.whatsappTo} placeholder="WhatsApp / SMS no" className="rounded border px-2 py-2" />
        <button className="rounded bg-black px-3 py-2 text-white">Ayarları kaydet</button>
        {msg && <p>{msg}</p>}
      </form>
      <section className="rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-semibold">Pazaryeri stok senkronu</h2>
        <ul>
          {connections.map((c) => (
            <li key={c.id}>
              {c.channel} · son {c.lastSyncAt || 'hiç'}
            </li>
          ))}
          {connections.length === 0 && <p>Bağlı kanal yok. Entegrasyonlar menüsünden Trendyol / HB / N11 ekleyin.</p>}
        </ul>
        <button type="button" className="mt-2 rounded border px-3 py-2" onClick={sync}>
          Stokları kuyruğa al
        </button>
      </section>
    </div>
  )
}
