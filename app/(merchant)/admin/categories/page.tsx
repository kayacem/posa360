import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { createCategory } from '../actions'

export default async function CategoriesPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const categories = await prisma.category.findMany({
    where: { tenantId: tenant.id },
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { products: true } } },
  })
  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">← Modüller</Link>
      <h1 className="mt-2 text-2xl font-bold">Kategoriler</h1>
      <form action={createCategory} className="mt-6 flex flex-wrap gap-2">
        <input name="name" required placeholder="Kategori adı" className="rounded-xl border px-3 py-2 text-sm" />
        <button className="rounded-xl bg-[#16131f] px-4 py-2 text-sm font-semibold text-[#c8f24a]">Ekle</button>
      </form>
      <ul className="mt-6 divide-y rounded-2xl border bg-white">
        {categories.map((category) => (
          <li key={category.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="font-medium">{category.name}</span>
            <span className="text-slate-500">{category._count.products} ürün · {category.isActive ? 'Aktif' : 'Pasif'}</span>
          </li>
        ))}
        {categories.length === 0 && <li className="px-4 py-10 text-center text-slate-500">Kategori yok.</li>}
      </ul>
    </div>
  )
}
