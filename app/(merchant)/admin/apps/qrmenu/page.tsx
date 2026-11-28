import { AppDesk } from '@/components/workspace/AppDesk'

export default function QrMenuPage() {
  return (
    <AppDesk
      title="QR menü"
      hint="Dijital menü bu hesaba bağlı. Müşteri telefonda görür."
      items={[
        { href: '/admin/products', label: 'Menü ürünleri', note: 'Kartlar' },
        { href: '/admin/categories', label: 'Kategoriler', note: 'Bölümler' },
        { href: '/admin/prices', label: 'Fiyatlar', note: 'Menü fiyatı' },
      ]}
    />
  )
}
