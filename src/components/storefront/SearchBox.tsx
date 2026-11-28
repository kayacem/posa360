'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

type Hit = { slug: string; name: string; price: number; image: string | null }

export function SearchBox() {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Hit[]>([])
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (q.trim().length < 2) {
      setItems([])
      return
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setItems(data.items || [])
      setOpen(true)
    }, 180)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return (
    <div ref={box} className="relative hidden md:block">
      <form
        action="/products"
        onSubmit={(e) => {
          e.preventDefault()
          router.push(`/products?q=${encodeURIComponent(q)}`)
          setOpen(false)
        }}
      >
        <input
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ürün, marka, SKU"
          className="w-56 rounded-lg border px-3 py-1.5 text-sm"
          autoComplete="off"
        />
      </form>
      {open && items.length > 0 && (
        <ul className="absolute right-0 z-30 mt-1 w-80 overflow-hidden rounded-xl border bg-white shadow-lg">
          {items.map((item) => (
            <li key={item.slug}>
              <Link
                href={`/product/${item.slug}`}
                className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50"
                onClick={() => setOpen(false)}
              >
                {item.image ? (
                  <img src={item.image} alt="" className="h-10 w-10 rounded object-cover" loading="lazy" />
                ) : (
                  <span className="grid h-10 w-10 place-items-center rounded bg-gray-100">📦</span>
                )}
                <span className="flex-1">{item.name}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/products?q=${encodeURIComponent(q)}`} className="block px-3 py-2 text-xs text-gray-500">
              Tüm sonuçlar
            </Link>
          </li>
        </ul>
      )}
    </div>
  )
}
