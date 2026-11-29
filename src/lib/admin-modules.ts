import type { MerchantRecordKind } from '@prisma/client'

export type AdminModule = {
  href: string
  title: string
  hint: string
}

/** E-ticaret paketinin mağaza panelinde açtığı modüller. */
export const ADMIN_MODULES: AdminModule[] = [
  { href: '/admin/adisyon', title: 'Adisyon', hint: 'Masa, mutfak, QR, kasa' },
  { href: '/admin/orders', title: 'Siparişler', hint: 'Gelen siparişler ve durum' },
  { href: '/admin/products', title: 'Ürünler', hint: 'Katalog ve vitrin' },
  { href: '/admin/stock', title: 'Stok', hint: 'Kart, depo, hareket, sayım' },
  { href: '/admin/prices', title: 'Fiyatlar', hint: 'Satış ve karşılaştırma fiyatı' },
  { href: '/admin/settings/shipping', title: 'Kargo', hint: 'Kargo kuralları' },
  { href: '/admin/accounting/invoices', title: 'Faturalar', hint: 'e-Fatura ve fiş' },
  { href: '/admin/accounting/cash', title: 'Kasa', hint: 'Kasa ve banka' },
  { href: '/admin/accounting', title: 'Muhasebe', hint: 'Yevmiye ve mizan' },
  { href: '/admin/m/EXPENSE', title: 'Giderler', hint: 'Mağaza giderleri' },
  { href: '/admin/customers', title: 'Müşteriler', hint: 'Alıcı kayıtları' },
  { href: '/admin/stock/suppliers', title: 'Tedarikçiler', hint: 'Tedarikçi kartları' },
  { href: '/admin/staff', title: 'Ekip', hint: 'Personel ve yetki' },
  { href: '/admin/reports', title: 'Raporlar', hint: 'Ciro ve sipariş özeti' },
  { href: '/admin/settings/payment', title: 'Bağlantılar', hint: 'Ödeme kuruluşları' },
  { href: '/admin/settings', title: 'Ayarlar', hint: 'Mağaza ayarları' },
  { href: '/admin/m/CHANNEL', title: 'Kanallar', hint: 'Satış kanalları' },
  { href: '/admin/categories', title: 'Kategoriler', hint: 'Ürün kategorileri' },
  { href: '/admin/stock/warehouses', title: 'Depolar', hint: 'Depo ve raf' },
  { href: '/admin/stock/purchases', title: 'Alışlar', hint: 'Satın alma siparişi' },
  { href: '/admin/m/QUOTE', title: 'Teklifler', hint: 'Verilen teklifler' },
  { href: '/admin/coupons', title: 'Kampanyalar', hint: 'Kupon ve indirim' },
  { href: '/admin/payments', title: 'Ödemeler', hint: 'Tahsilat durumu' },
  { href: '/admin/accounting/cash', title: 'Bankalar', hint: 'Banka ve ekstre' },
  { href: '/admin/returns', title: 'İadeler', hint: 'İade talepleri' },
  { href: '/admin/m/NOTIFICATION', title: 'Bildirimler', hint: 'Panel notları' },
  { href: '/admin/m/TASK', title: 'Görevler', hint: 'Yapılacak işler' },
  { href: '/admin/m/DOCUMENT', title: 'Belgeler', hint: 'Evrak kayıtları' },
  { href: '/admin/roles', title: 'Roller', hint: 'Sahip, yönetici, depo, muhasebe' },
  { href: '/admin/content', title: 'İçerik', hint: 'Banner ve sayfalar' },
  { href: '/admin/integrations', title: 'Entegrasyonlar', hint: 'Kargo, e-fatura, pazaryeri' },
]

export const RECORD_KINDS = [
  'INVOICE',
  'CASH',
  'EXPENSE',
  'SUPPLIER',
  'CHANNEL',
  'WAREHOUSE',
  'PURCHASE',
  'QUOTE',
  'BANK',
  'NOTIFICATION',
  'TASK',
  'DOCUMENT',
] as const

export type RecordKind = (typeof RECORD_KINDS)[number]

export const RECORD_LABEL: Record<RecordKind, { title: string; noun: string; amount: boolean }> = {
  INVOICE: { title: 'Faturalar', noun: 'Fatura', amount: true },
  CASH: { title: 'Kasa', noun: 'Kasa hareketi', amount: true },
  EXPENSE: { title: 'Giderler', noun: 'Gider', amount: true },
  SUPPLIER: { title: 'Tedarikçiler', noun: 'Tedarikçi', amount: false },
  CHANNEL: { title: 'Kanallar', noun: 'Kanal', amount: false },
  WAREHOUSE: { title: 'Depolar', noun: 'Depo', amount: false },
  PURCHASE: { title: 'Alışlar', noun: 'Alış', amount: true },
  QUOTE: { title: 'Teklifler', noun: 'Teklif', amount: true },
  BANK: { title: 'Bankalar', noun: 'Banka hesabı', amount: false },
  NOTIFICATION: { title: 'Bildirimler', noun: 'Bildirim', amount: false },
  TASK: { title: 'Görevler', noun: 'Görev', amount: false },
  DOCUMENT: { title: 'Belgeler', noun: 'Belge', amount: false },
}

export function isRecordKind(value: string): value is MerchantRecordKind {
  return (RECORD_KINDS as readonly string[]).includes(value)
}
