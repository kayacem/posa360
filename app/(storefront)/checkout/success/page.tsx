import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, Package, Truck } from 'lucide-react'
import { getTenantContext } from '@/lib/tenant'
import prisma from '@/lib/db'
import { formatCurrency } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderNumber?: string }>
}) {
  const { orderNumber } = await searchParams
  const tenant = await getTenantContext()
  const order = orderNumber && tenant
    ? await prisma.order.findFirst({
        where: { tenantId: tenant.id, orderNumber },
        include: { payments: true },
      })
    : null

  const paid = order?.paymentStatus === 'PAID'
  const pendingPay = order && ['bank_transfer', 'cash_on_delivery'].includes(order.paymentMethod || '')

  return (
    <div className="container mx-auto px-4 py-16">
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>
            <CardTitle className="mb-2 text-3xl">Siparişiniz alındı</CardTitle>
            <p className="text-gray-600">
              {paid
                ? 'Ödemeniz doğrulandı.'
                : pendingPay
                  ? 'Sipariş kaydedildi. Havale veya kapıda ödeme bekleniyor.'
                  : 'Sipariş oluşturuldu. Kart ödemesi henüz doğrulanmadıysa takip sayfasını kontrol edin.'}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-lg bg-blue-50 p-6 text-center">
            <p className="mb-1 text-sm text-gray-600">Sipariş numaranız</p>
            <p className="text-2xl font-bold">{order?.orderNumber || orderNumber || '—'}</p>
            {order && (
              <p className="mt-2 text-sm">{formatCurrency(order.total, tenant?.settings.currency)}</p>
            )}
          </div>
          <div className="grid gap-4 text-center md:grid-cols-3">
            <div className="p-4">
              <Package className="mx-auto mb-2 h-8 w-8 text-blue-600" />
              <p className="mb-1 font-semibold">Hazırlanıyor</p>
            </div>
            <div className="p-4">
              <Truck className="mx-auto mb-2 h-8 w-8 text-blue-600" />
              <p className="mb-1 font-semibold">Kargo</p>
            </div>
            <div className="p-4">
              <CheckCircle className="mx-auto mb-2 h-8 w-8 text-blue-600" />
              <p className="mb-1 font-semibold">Teslim</p>
            </div>
          </div>
          <div className="flex gap-4">
            <Link href={orderNumber ? `/track?orderNumber=${orderNumber}` : '/track'} className="flex-1">
              <Button variant="outline" className="w-full">
                Siparişi takip et
              </Button>
            </Link>
            <Link href="/products" className="flex-1">
              <Button className="w-full">Alışverişe devam</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
