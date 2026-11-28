import { AppDesk } from '@/components/workspace/AppDesk'

export default function RandevuPage() {
  return (
    <AppDesk
      title="Randevu"
      hint="Saat, personel ve müşteri notu."
      items={[
        { href: '/admin/customers', label: 'Müşteriler', note: 'Kayıtlı kişiler' },
        { href: '/admin/m/TASK', label: 'Takvim işleri', note: 'Günlük randevu notu' },
        { href: '/admin/staff', label: 'Ekip', note: 'Personel saatleri' },
      ]}
    />
  )
}
