import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { ContentEditor } from '@/components/merchant/ContentEditor'

export default async function ContentPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  const [blocks, pages] = await Promise.all([
    prisma.contentBlock.findMany({ where: { tenantId: tenant.id }, orderBy: { sortOrder: 'asc' } }),
    prisma.page.findMany({ where: { tenantId: tenant.id }, orderBy: { title: 'asc' } }),
  ])
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">İçerik</h1>
      <p className="mb-6 text-sm text-slate-500">Banner, ana sayfa blokları ve statik sayfalar</p>
      <ContentEditor blocks={blocks} pages={pages} />
    </div>
  )
}
