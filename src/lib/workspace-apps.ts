export type WorkspaceAppId =
  | 'eticaret'
  | 'pazaryeri'
  | 'stok'
  | 'muhasebe'
  | 'adisyon'
  | 'randevu'
  | 'konaklama'
  | 'yonetim'
  | 'qrmenu'
  | 'seo'

export type WorkspaceApp = {
  id: WorkspaceAppId
  href: string
  title: string
  hint: string
}

export const WORKSPACE_APPS: WorkspaceApp[] = [
  { id: 'eticaret', href: '/admin', title: 'E-ticaret', hint: 'Mağaza, sipariş, vitrin' },
  { id: 'pazaryeri', href: '/admin/apps/pazaryeri', title: 'Pazaryeri araştırma', hint: 'Amazon, Etsy, Trendyol' },
  { id: 'stok', href: '/admin/stock', title: 'Stok takip', hint: 'Adet ve kritik eşik' },
  { id: 'muhasebe', href: '/admin/accounting', title: 'Muhasebe', hint: 'TDHP, yevmiye, e-fatura' },
  { id: 'adisyon', href: '/admin/adisyon', title: 'Adisyon', hint: 'Masa, mutfak, QR, kasa' },
  { id: 'randevu', href: '/admin/apps/randevu', title: 'Randevu', hint: 'Saat ve müşteri' },
  { id: 'konaklama', href: '/admin/apps/konaklama', title: 'Konaklama', hint: 'Oda ve rezervasyon' },
  { id: 'yonetim', href: '/admin/apps/yonetim', title: 'İş yönetim', hint: 'Görev ve ekip' },
  { id: 'qrmenu', href: '/admin/adisyon/qr', title: 'QR menü', hint: 'Dijital menü' },
  { id: 'seo', href: '/admin/apps/seo', title: 'Site SEO check', hint: 'Sayfa ve arama' },
]

export const PLAN_FEATURES = [
  'E-ticaret mağazası',
  'Amazon, Etsy, Trendyol ürün araştırma',
  'Stok takip',
  'Muhasebe',
  'Adisyon',
  'Randevu',
  'Konaklama',
  'İş yönetim',
  'QR menü',
  'Site SEO check',
]

export const PLAN_LIMITS: Record<string, { maxProducts: number; maxOrders: number; maxStaff: number }> = {
  baslangic: { maxProducts: 100, maxOrders: 1000, maxStaff: 2 },
  profesyonel: { maxProducts: 2000, maxOrders: 20000, maxStaff: 10 },
  kurumsal: { maxProducts: 20000, maxOrders: 200000, maxStaff: 50 },
}
