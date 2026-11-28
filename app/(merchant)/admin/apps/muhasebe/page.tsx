import { AppDesk } from '@/components/workspace/AppDesk'

export default function MuhasebePage() {
  return (
    <AppDesk
      title="Muhasebe"
      hint="Kasa, gider ve fatura aynı hesaptan."
      items={[
        { href: '/admin/m/CASH', label: 'Kasa', note: 'Giriş ve çıkış' },
        { href: '/admin/m/EXPENSE', label: 'Giderler', note: 'Mağaza gideri' },
        { href: '/admin/m/INVOICE', label: 'Faturalar', note: 'Satış faturası' },
        { href: '/admin/payments', label: 'Ödemeler', note: 'Tahsilat durumu' },
        { href: '/admin/m/BANK', label: 'Bankalar', note: 'Hesap kartları' },
        { href: '/admin/reports', label: 'Raporlar', note: 'Ciro özeti' },
      ]}
    />
  )
}
