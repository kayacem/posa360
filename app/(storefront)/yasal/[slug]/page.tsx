import { getTenantContext } from '@/lib/tenant'
import { notFound } from 'next/navigation'
import {
  mesafeliSatis,
  onBilgilendirme,
  kvkkMetni,
  cerezPolitikasi,
  iadePolitikasi,
  sellerLines,
} from '@/lib/legal'

export const dynamic = 'force-dynamic'

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') notFound()
  const { slug } = await params
  const seller = { name: tenant.name, ...tenant.seller }
  const map: Record<string, { title: string; body: string }> = {
    'mesafeli-satis': { title: 'Mesafeli satış sözleşmesi', body: mesafeliSatis(seller) },
    'on-bilgilendirme': { title: 'Ön bilgilendirme formu', body: onBilgilendirme(seller) },
    kvkk: { title: 'KVKK aydınlatma metni', body: kvkkMetni(seller) },
    cerez: { title: 'Çerez politikası', body: cerezPolitikasi() },
    iade: { title: 'İade ve değişim (14 gün cayma)', body: iadePolitikasi(seller) },
    satici: {
      title: 'Satıcı bilgileri',
      body: ['Yasal satıcı bilgileri', ...sellerLines(seller)].join('\n'),
    },
  }
  const page = map[slug]
  if (!page) notFound()
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">{page.title}</h1>
      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-700">{page.body}</pre>
    </div>
  )
}
