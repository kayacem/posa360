'use client'

import { useState } from 'react'

export function IntegrationsForm({
  seller,
  analytics,
}: {
  seller: {
    companyName: string | null
    address: string | null
    taxNumber: string | null
    mersisNumber: string | null
    contactEmail: string | null
    contactPhone: string | null
  } | null
  analytics: { ga4Id: string | null; metaPixelId: string | null; merchantFeed: boolean } | null
  notifications: unknown
  invoices: unknown
  markets: unknown
}) {
  const [msg, setMsg] = useState('')

  async function post(body: Record<string, unknown>) {
    const res = await fetch('/api/admin/integrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setMsg(res.ok ? 'Kaydedildi' : 'Hata')
  }

  return (
    <div className="space-y-6">
      <form
        className="space-y-2 rounded-2xl border bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          post({
            kind: 'seller',
            companyName: fd.get('companyName'),
            address: fd.get('address'),
            taxNumber: fd.get('taxNumber'),
            mersisNumber: fd.get('mersisNumber'),
            contactEmail: fd.get('contactEmail'),
            contactPhone: fd.get('contactPhone'),
          })
        }}
      >
        <h2 className="font-semibold">Satıcı / yasal bilgiler</h2>
        <input name="companyName" defaultValue={seller?.companyName || ''} placeholder="Unvan" className="w-full rounded border px-3 py-2" />
        <input name="address" defaultValue={seller?.address || ''} placeholder="Adres" className="w-full rounded border px-3 py-2" />
        <input name="taxNumber" defaultValue={seller?.taxNumber || ''} placeholder="Vergi no" className="w-full rounded border px-3 py-2" />
        <input name="mersisNumber" defaultValue={seller?.mersisNumber || ''} placeholder="MERSİS" className="w-full rounded border px-3 py-2" />
        <input name="contactEmail" defaultValue={seller?.contactEmail || ''} placeholder="E-posta" className="w-full rounded border px-3 py-2" />
        <input name="contactPhone" defaultValue={seller?.contactPhone || ''} placeholder="Telefon" className="w-full rounded border px-3 py-2" />
        <button className="rounded bg-black px-4 py-2 text-white">Kaydet</button>
      </form>

      <form
        className="space-y-2 rounded-2xl border bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          post({ kind: 'analytics', ga4Id: fd.get('ga4Id'), metaPixelId: fd.get('metaPixelId'), merchantFeed: fd.get('merchantFeed') === 'on' })
        }}
      >
        <h2 className="font-semibold">Analitik</h2>
        <input name="ga4Id" defaultValue={analytics?.ga4Id || ''} placeholder="GA4 ölçüm ID" className="w-full rounded border px-3 py-2" />
        <input name="metaPixelId" defaultValue={analytics?.metaPixelId || ''} placeholder="Meta Pixel ID" className="w-full rounded border px-3 py-2" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="merchantFeed" defaultChecked={analytics?.merchantFeed} />
          Google Merchant feed (/api/feed/google)
        </label>
        <button className="rounded bg-black px-4 py-2 text-white">Kaydet</button>
      </form>

      {[
        ['notification', 'netgsm', 'Netgsm SMS', ['user', 'password', 'header']],
        ['notification', 'iletimerkezi', 'İletimerkezi SMS', ['key', 'hash']],
        ['invoice', 'parasut', 'Paraşüt e-fatura', ['clientId', 'clientSecret', 'companyId']],
        ['invoice', 'logo', 'Logo e-fatura', ['apiKey']],
        ['invoice', 'uyumsoft', 'Uyumsoft', ['username', 'password']],
        ['invoice', 'foriba', 'Foriba', ['apiKey']],
        ['marketplace', 'trendyol', 'Trendyol', ['sellerId', 'apiKey', 'apiSecret']],
        ['marketplace', 'hepsiburada', 'Hepsiburada', ['merchantId', 'secret']],
        ['marketplace', 'n11', 'N11', ['apiKey', 'apiSecret']],
        ['marketplace', 'amazon', 'Amazon', ['refreshToken', 'marketplaceId']],
      ].map(([kind, provider, title, fields]) => (
        <form
          key={String(provider)}
          className="space-y-2 rounded-2xl border bg-white p-5"
          onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const credentials: Record<string, string> = {}
            ;(fields as string[]).forEach((field) => {
              credentials[field] = String(fd.get(field) || '')
            })
            post({
              kind,
              provider: kind === 'marketplace' ? undefined : provider,
              channel: kind === 'marketplace' ? provider : undefined,
              isActive: fd.get('isActive') === 'on',
              credentials,
            })
          }}
        >
          <h2 className="font-semibold">{String(title)}</h2>
          {(fields as string[]).map((field) => (
            <input key={field} name={field} placeholder={field} className="w-full rounded border px-3 py-2" />
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isActive" /> Aktif
          </label>
          <button className="rounded bg-black px-4 py-2 text-white">Kaydet</button>
        </form>
      ))}
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  )
}
