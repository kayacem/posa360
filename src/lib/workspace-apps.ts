export type WorkspaceAppId =
  | 'eticaret'
  | 'stok'
  | 'fatura'
  | 'muhasebe'
  | 'adisyon'
  | 'pazaryeri'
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
  host: string
  related: WorkspaceAppId[]
  nav: { href: string; label: string }[]
  match: (path: string) => boolean
}

const ETICARET_PREFIXES = [
  '/admin/eticaret',
  '/admin/orders',
  '/admin/products',
  '/admin/customers',
  '/admin/reports',
  '/admin/coupons',
  '/admin/returns',
  '/admin/categories',
  '/admin/payments',
  '/admin/content',
  '/admin/integrations',
  '/admin/modules',
  '/admin/m/',
]

function starts(path: string, prefix: string) {
  return path === prefix || path.startsWith(`${prefix}/`)
}

export const WORKSPACE_APPS: WorkspaceApp[] = [
  {
    id: 'eticaret',
    href: '/admin/eticaret',
    title: 'E-ticaret',
    hint: 'Mağaza, sipariş, vitrin',
    host: 'eticaret.posa',
    related: ['stok', 'fatura', 'pazaryeri', 'muhasebe'],
    nav: [
      { href: '/admin/eticaret', label: 'Özet' },
      { href: '/admin/orders', label: 'Siparişler' },
      { href: '/admin/products', label: 'Ürünler' },
      { href: '/admin/categories', label: 'Kategoriler' },
      { href: '/admin/customers', label: 'Müşteriler' },
      { href: '/admin/payments', label: 'Ödemeler' },
      { href: '/admin/returns', label: 'İadeler' },
      { href: '/admin/coupons', label: 'Kuponlar' },
      { href: '/admin/reports', label: 'Raporlar' },
    ],
    match: (path) => ETICARET_PREFIXES.some((p) => starts(path, p)),
  },
  {
    id: 'stok',
    href: '/admin/stock',
    title: 'Stok takip',
    hint: 'Depo, hareket, kritik eşik',
    host: 'stok.posa',
    related: ['adisyon', 'eticaret', 'muhasebe'],
    nav: [
      { href: '/admin/stock', label: 'Özet' },
      { href: '/admin/stock/cards', label: 'Stok kartları' },
      { href: '/admin/stock/warehouses', label: 'Depolar' },
      { href: '/admin/stock/movements', label: 'Hareketler' },
      { href: '/admin/stock/transfers', label: 'Transfer' },
      { href: '/admin/stock/counts', label: 'Sayım' },
      { href: '/admin/stock/purchases', label: 'Satın alma' },
      { href: '/admin/stock/suppliers', label: 'Tedarikçi' },
      { href: '/admin/stock/production', label: 'Üretim' },
      { href: '/admin/stock/alerts', label: 'Uyarılar' },
      { href: '/admin/stock/reports', label: 'Raporlar' },
      { href: '/admin/stock/labels', label: 'Etiket' },
      { href: '/admin/stock/mobile', label: 'Mobil sayım' },
      { href: '/admin/stock/settings', label: 'Ayarlar' },
    ],
    match: (path) => starts(path, '/admin/stock') || starts(path, '/admin/prices'),
  },
  {
    id: 'fatura',
    href: '/admin/fatura',
    title: 'Fatura',
    hint: 'Satış, alış, e-fatura',
    host: 'fatura.posa',
    related: ['muhasebe', 'eticaret', 'adisyon'],
    nav: [
      { href: '/admin/fatura', label: 'Faturalar' },
      { href: '/admin/accounting/partners', label: 'Cari' },
      { href: '/admin/orders', label: 'Siparişler' },
      { href: '/admin/accounting/invoices', label: 'e-Belge kuyruğu' },
    ],
    match: (path) => starts(path, '/admin/fatura'),
  },
  {
    id: 'muhasebe',
    href: '/admin/accounting',
    title: 'Muhasebe',
    hint: 'TDHP, yevmiye, e-defter',
    host: 'muhasebe.posa',
    related: ['fatura', 'eticaret', 'stok', 'adisyon'],
    nav: [
      { href: '/admin/accounting', label: 'Özet' },
      { href: '/admin/accounting/coa', label: 'Hesap planı' },
      { href: '/admin/accounting/vouchers', label: 'Yevmiye' },
      { href: '/admin/accounting/ledger', label: 'Kebir / mizan' },
      { href: '/admin/accounting/partners', label: 'Cari' },
      { href: '/admin/accounting/invoices', label: 'Fatura / e-belge' },
      { href: '/admin/accounting/cash', label: 'Kasa / banka' },
      { href: '/admin/accounting/checks', label: 'Çek / senet' },
      { href: '/admin/accounting/assets', label: 'Duran varlık' },
      { href: '/admin/accounting/payroll', label: 'Bordro' },
      { href: '/admin/accounting/tax', label: 'Vergi' },
      { href: '/admin/accounting/reports', label: 'Mali tablolar' },
      { href: '/admin/accounting/edefter', label: 'e-Defter' },
      { href: '/admin/accounting/fx', label: 'Döviz' },
      { href: '/admin/accounting/inbox', label: 'Belge paylaşımı' },
      { href: '/admin/accounting/settings', label: 'Ayarlar' },
    ],
    match: (path) => starts(path, '/admin/accounting'),
  },
  {
    id: 'qrmenu',
    href: '/admin/adisyon/qr',
    title: 'QR menü',
    hint: 'Masaya kod, telefonda menü',
    host: 'qrmenu.posa',
    related: ['adisyon', 'stok'],
    nav: [
      { href: '/admin/adisyon/qr', label: 'QR kodlar' },
      { href: '/admin/adisyon/menu', label: 'Menü' },
      { href: '/admin/adisyon', label: 'Salon' },
    ],
    match: (path) => starts(path, '/admin/adisyon/qr') || starts(path, '/admin/apps/qrmenu'),
  },
  {
    id: 'adisyon',
    href: '/admin/adisyon',
    title: 'Adisyon',
    hint: 'Masa, mutfak, kasa',
    host: 'adisyon.posa',
    related: ['stok', 'qrmenu', 'fatura', 'muhasebe'],
    nav: [
      { href: '/admin/adisyon', label: 'Salon' },
      { href: '/admin/adisyon/kitchen', label: 'Mutfak' },
      { href: '/admin/adisyon/menu', label: 'Menü' },
      { href: '/admin/adisyon/tables', label: 'Masalar' },
      { href: '/admin/adisyon/staff', label: 'Personel' },
      { href: '/admin/adisyon/reports', label: 'Rapor' },
      { href: '/admin/adisyon/qr', label: 'QR menü' },
      { href: '/admin/adisyon/settings', label: 'Ayarlar' },
    ],
    match: (path) => starts(path, '/admin/adisyon') || starts(path, '/admin/apps/adisyon'),
  },
  {
    id: 'pazaryeri',
    href: '/admin/apps/pazaryeri',
    title: 'Pazaryeri',
    hint: 'Amazon, Etsy, Trendyol',
    host: 'pazaryeri.posa',
    related: ['eticaret', 'stok'],
    nav: [{ href: '/admin/apps/pazaryeri', label: 'Araştırma' }],
    match: (path) => starts(path, '/admin/apps/pazaryeri'),
  },
  {
    id: 'randevu',
    href: '/admin/apps/randevu',
    title: 'Randevu',
    hint: 'Saat ve müşteri',
    host: 'randevu.posa',
    related: ['yonetim', 'eticaret'],
    nav: [{ href: '/admin/apps/randevu', label: 'Takvim' }],
    match: (path) => starts(path, '/admin/apps/randevu'),
  },
  {
    id: 'konaklama',
    href: '/admin/apps/konaklama',
    title: 'Konaklama',
    hint: 'Oda ve rezervasyon',
    host: 'konaklama.posa',
    related: ['muhasebe', 'yonetim'],
    nav: [{ href: '/admin/apps/konaklama', label: 'Odalar' }],
    match: (path) => starts(path, '/admin/apps/konaklama'),
  },
  {
    id: 'yonetim',
    href: '/admin/apps/yonetim',
    title: 'İş yönetim',
    hint: 'Görev ve ekip',
    host: 'yonetim.posa',
    related: ['randevu', 'muhasebe'],
    nav: [{ href: '/admin/apps/yonetim', label: 'Görevler' }],
    match: (path) => starts(path, '/admin/apps/yonetim'),
  },
  {
    id: 'seo',
    href: '/admin/apps/seo',
    title: 'Site SEO',
    hint: 'Sayfa ve arama',
    host: 'seo.posa',
    related: ['eticaret'],
    nav: [{ href: '/admin/apps/seo', label: 'Kontrol' }],
    match: (path) => starts(path, '/admin/apps/seo'),
  },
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

const LAUNCHER = ['/admin/settings', '/admin/setup', '/admin/staff', '/admin/roles']

export function appById(id: WorkspaceAppId) {
  return WORKSPACE_APPS.find((app) => app.id === id) || null
}

export function appFromPath(path: string): WorkspaceApp | null {
  const clean = path.replace(/\/+$/, '') || '/'
  if (clean === '/admin' || LAUNCHER.some((p) => starts(clean, p))) return null
  return WORKSPACE_APPS.find((app) => app.match(clean)) || null
}

export function navItemActive(href: string, path: string, homeHref: string) {
  if (href === homeHref) return path === href || path === `${href}/`
  return path === href || path.startsWith(`${href}/`)
}
