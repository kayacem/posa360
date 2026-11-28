import { AppDesk } from '@/components/workspace/AppDesk'

export default function YonetimPage() {
  return (
    <AppDesk
      title="İş yönetim"
      hint="Görev, ekip ve belge."
      items={[
        { href: '/admin/m/TASK', label: 'Görevler', note: 'Yapılacak iş' },
        { href: '/admin/staff', label: 'Ekip', note: 'Personel' },
        { href: '/admin/roles', label: 'Roller', note: 'Yetki' },
        { href: '/admin/m/DOCUMENT', label: 'Belgeler', note: 'Evrak' },
      ]}
    />
  )
}
