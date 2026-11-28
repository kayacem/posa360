import Link from 'next/link'
import { auth } from '@/lib/next-auth'
import { getTenantContext } from '@/lib/tenant'

export const dynamic = 'force-dynamic'

export default async function AccountPage() {
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'storefront') return <div className="p-8">Mağaza bulunamadı</div>
  const session = await auth()

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Hesabım</h1>
      {!session ? (
        <div className="mt-6 space-y-3 text-gray-700">
          <p>
            <Link href="/login" className="font-semibold text-[#5540d7]">
              Giriş yap
            </Link>{' '}
            veya{' '}
            <Link href="/account/register" className="font-semibold text-[#5540d7]">
              üye ol
            </Link>
            . Misafir siparişini <Link href="/track" className="underline">takip</Link> sayfasından sorgulayabilirsin.
          </p>
          <p className="text-sm">
            <Link href="/account/sifre-sifirla" className="underline">
              Şifremi unuttum
            </Link>
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y rounded-2xl border bg-white">
          {[
            ['/account/orders', 'Siparişlerim'],
            ['/account/addresses', 'Adres defteri'],
            ['/account/favorites', 'Favorilerim'],
            ['/track', 'Sipariş takip'],
            ['/account/sifre-sifirla', 'Şifre sıfırla'],
          ].map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="block px-4 py-3 text-sm font-medium hover:bg-gray-50">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
