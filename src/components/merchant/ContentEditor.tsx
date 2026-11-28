'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Block = {
  id: string
  kind: string
  title: string
  body: string
  imageUrl: string | null
  href: string | null
  sortOrder: number
  isActive: boolean
}

export function ContentEditor({
  blocks,
  pages,
}: {
  blocks: Block[]
  pages: Array<{ id: string; title: string; slug: string; isActive: boolean }>
}) {
  const router = useRouter()
  const [form, setForm] = useState({ kind: 'banner', title: '', body: '', imageUrl: '', href: '', sortOrder: '0' })

  async function save(e: React.FormEvent) {
    e.preventDefault()
    await fetch('/api/admin/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    router.refresh()
  }

  async function remove(id: string) {
    await fetch('/api/admin/content', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    router.refresh()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={save} className="space-y-3 rounded-2xl border bg-white p-5">
        <select className="w-full rounded border px-3 py-2" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          <option value="banner">Banner</option>
          <option value="home">Ana sayfa bloğu</option>
          <option value="page">Statik sayfa kartı</option>
        </select>
        <input className="w-full rounded border px-3 py-2" placeholder="Başlık" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea className="w-full rounded border px-3 py-2" placeholder="Metin" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" placeholder="Görsel URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
        <input className="w-full rounded border px-3 py-2" placeholder="Bağlantı" value={form.href} onChange={(e) => setForm({ ...form, href: e.target.value })} />
        <button className="rounded-lg bg-black px-4 py-2 text-white">Ekle</button>
      </form>
      <div className="space-y-3">
        {blocks.map((block) => (
          <article key={block.id} className="rounded-2xl border bg-white p-4">
            <div className="flex justify-between">
              <h3 className="font-semibold">
                {block.kind}: {block.title}
              </h3>
              <button className="text-xs text-red-600" onClick={() => remove(block.id)}>
                Sil
              </button>
            </div>
            <p className="text-sm text-slate-600">{block.body}</p>
          </article>
        ))}
        <h2 className="pt-4 font-semibold">Statik sayfalar</h2>
        {pages.map((page) => (
          <p key={page.id} className="text-sm">
            /{page.slug} — {page.title} {page.isActive ? '' : '(pasif)'}
          </p>
        ))}
      </div>
    </div>
  )
}
