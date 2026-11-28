import { getTenantContext } from '@/lib/tenant'
import { getCart } from '@/lib/cart'
import { redirect } from 'next/navigation'
import { CheckoutForm } from '@/components/checkout/CheckoutForm'
import { auth } from '@/lib/next-auth'

export const dynamic = 'force-dynamic'

export default async function CheckoutPage() {
  const tenant = await getTenantContext()
  const cart = await getCart()
  const session = await auth()

  if (!tenant) {
    return <div>Mağaza bulunamadı</div>
  }

  if (cart.items.length === 0) {
    redirect('/cart')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">Ödeme</h1>
      <CheckoutForm tenant={tenant} cart={cart} loggedIn={Boolean(session?.user)} />
    </div>
  )
}
