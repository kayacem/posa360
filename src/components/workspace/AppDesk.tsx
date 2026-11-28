import Link from 'next/link'

export function AppDesk({
  title,
  hint,
  items,
}: {
  title: string
  hint: string
  items: { href: string; label: string; note: string }[]
}) {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-neutral-500">{hint}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm hover:border-black/20"
          >
            <p className="font-semibold">{item.label}</p>
            <p className="mt-1 text-sm text-neutral-500">{item.note}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
