import { AppDesk } from '@/components/workspace/AppDesk'

export default function KonaklamaPage() {
  return (
    <AppDesk
      title="Konaklama"
      hint="Oda, rezervasyon ve giriş-çıkış."
      items={[
        { href: '/admin/m/WAREHOUSE', label: 'Odalar', note: 'Oda / birim kartı' },
        { href: '/admin/orders', label: 'Rezervasyonlar', note: 'Konaklama siparişi' },
        { href: '/admin/customers', label: 'Misafirler', note: 'Konuk kayıtları' },
      ]}
    />
  )
}
