import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import Link from 'next/link'
import { ShoppingCart, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SearchBox } from '@/components/storefront/SearchBox'
import { AnalyticsPixels } from '@/components/storefront/AnalyticsPixels'
import { CookieBanner } from '@/components/storefront/CookieBanner'
import { sellerLines } from '@/lib/legal'

export const dynamic = 'force-dynamic'

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const tenant = await getTenantContext()

  if (!tenant || tenant.type !== 'storefront') {
    return (
      <div className="p-8 text-center">
        <h1 className="mb-4 text-2xl font-bold">Mağaza Bulunamadı</h1>
        <p className="text-gray-600">Bu domain'e ait bir mağaza bulunamadı.</p>
      </div>
    )
  }

  const analytics = await prisma.analyticsSetting.findUnique({ where: { tenantId: tenant.id } }).catch(() => null)
  const lines = sellerLines({ name: tenant.name, ...tenant.seller })

  return (
    <div className="flex min-h-screen flex-col">
      <AnalyticsPixels ga4Id={analytics?.ga4Id} metaPixelId={analytics?.metaPixelId} />
      <header className="border-b bg-white" style={{ borderBottomColor: tenant.settings.primaryColor + '20' }}>
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              {tenant.settings.logoUrl ? (
                <img src={tenant.settings.logoUrl} alt={tenant.name} className="h-10 w-auto" />
              ) : (
                <span className="text-2xl font-bold" style={{ color: tenant.settings.primaryColor }}>
                  {tenant.name}
                </span>
              )}
            </Link>

            <nav className="hidden items-center space-x-6 md:flex">
              <Link href="/" className="text-sm font-medium hover:text-gray-600">
                Ana Sayfa
              </Link>
              <Link href="/products" className="text-sm font-medium hover:text-gray-600">
                Ürünler
              </Link>
              <Link href="/categories" className="text-sm font-medium hover:text-gray-600">
                Kategoriler
              </Link>
              <Link href="/track" className="text-sm font-medium hover:text-gray-600">
                Sipariş takip
              </Link>
            </nav>

            <div className="flex items-center space-x-3">
              <SearchBox />
              <Link href="/account">
                <Button variant="ghost" size="icon">
                  <User className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/cart">
                <Button
                  variant="default"
                  size="icon"
                  style={{
                    backgroundColor: tenant.settings.primaryColor,
                    color: tenant.settings.secondaryColor,
                  }}
                >
                  <ShoppingCart className="h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {tenant.settings.bannerUrl && (
        <div className="w-full bg-gray-100">
          <img
            src={tenant.settings.bannerUrl}
            alt={`${tenant.name} banner`}
            className="max-h-56 w-full object-cover"
            loading="eager"
          />
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="mt-auto border-t bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div>
              <h3 className="mb-4 font-bold">{tenant.name}</h3>
              <ul className="space-y-1 text-xs text-gray-600">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Kurumsal</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about" className="text-gray-600 hover:text-gray-900">
                    Hakkımızda
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-gray-600 hover:text-gray-900">
                    İletişim
                  </Link>
                </li>
                <li>
                  <Link href="/yasal/satici" className="text-gray-600 hover:text-gray-900">
                    Satıcı bilgileri
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Yardım</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/shipping" className="text-gray-600 hover:text-gray-900">
                    Kargo & Teslimat
                  </Link>
                </li>
                <li>
                  <Link href="/yasal/iade" className="text-gray-600 hover:text-gray-900">
                    İptal & İade (14 gün)
                  </Link>
                </li>
                <li>
                  <Link href="/track" className="text-gray-600 hover:text-gray-900">
                    Sipariş takip
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold">Yasal</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/yasal/mesafeli-satis" className="text-gray-600 hover:text-gray-900">
                    Mesafeli satış
                  </Link>
                </li>
                <li>
                  <Link href="/yasal/on-bilgilendirme" className="text-gray-600 hover:text-gray-900">
                    Ön bilgilendirme
                  </Link>
                </li>
                <li>
                  <Link href="/yasal/kvkk" className="text-gray-600 hover:text-gray-900">
                    KVKK
                  </Link>
                </li>
                <li>
                  <Link href="/yasal/cerez" className="text-gray-600 hover:text-gray-900">
                    Çerez politikası
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t pt-8 text-center text-sm text-gray-600">
            <p>
              © {new Date().getFullYear()} {tenant.seller.companyName || tenant.name}. Tüm hakları saklıdır.
            </p>
            <p className="mt-2 text-xs">Powered by POSA360</p>
          </div>
        </div>
      </footer>
      <CookieBanner />
    </div>
  )
}
