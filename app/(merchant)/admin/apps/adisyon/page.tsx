import { AppDesk } from '@/components/workspace/AppDesk'

export default function AdisyonPage() {
  return (
    <AppDesk
      title="Adisyon"
      hint="Masa, sipariş ve kasa. Restoran adisyonu bu hesaba bağlı."
      items={[
        { href: '/admin/orders', label: 'Açık hesaplar', note: 'Sipariş listesi' },
        { href: '/admin/m/CASH', label: 'Kasa', note: 'Gün sonu' },
        { href: '/admin/products', label: 'Menü ürünleri', note: 'Satış kalemleri' },
      ]}
    />
  )
}
