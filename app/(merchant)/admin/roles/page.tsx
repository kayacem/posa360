import Link from 'next/link'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'

const ROLES = [
  { id: 'TENANT_OWNER', title: 'Sahip', body: 'Mağazanın tamamı: ürün, sipariş, ödeme, ekip ve ayarlar.' },
  { id: 'TENANT_ADMIN', title: 'Yönetici', body: 'Operasyon ve ayarlar. Sahip hesabını silmez.' },
  { id: 'TENANT_STAFF', title: 'Personel', body: 'Kendisine açılan izinler kadar: sipariş, ürün veya sadece görüntüleme.' },
  { id: 'depo', title: 'Depo (personel preset)', body: 'Stok, depo ve sipariş hazırlama. Ekip > izin: warehouse, orders, products.' },
  { id: 'muhasebe', title: 'Muhasebe (personel preset)', body: 'Faturalar, raporlar, tahsilat. Ekip > izin: accounting, orders.' },
]

export default async function RolesPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>
  const people = await prisma.tenantUser.findMany({
    where: { tenantId: tenant.id },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'asc' },
  })
  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">← Modüller</Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Roller</h1>
        <Link href="/admin/staff" className="text-sm font-semibold text-[#5540d7]">Ekibi yönet</Link>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {ROLES.map((role) => (
          <article key={role.id} className="rounded-2xl border bg-white p-4">
            <h2 className="font-semibold">{role.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{role.body}</p>
            <p className="mt-3 text-xs text-slate-400">{people.filter((person) => person.role === role.id).length} kişi</p>
          </article>
        ))}
      </div>
      <ul className="mt-6 divide-y rounded-2xl border bg-white">
        {people.map((person) => (
          <li key={person.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>{person.user.name} · {person.user.email}</span>
            <span className="font-medium">{ROLES.find((role) => role.id === person.role)?.title || person.role}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
