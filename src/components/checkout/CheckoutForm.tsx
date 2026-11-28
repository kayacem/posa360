'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { computeOrderTotals } from '@/lib/order-totals'
import type { TenantContext } from '@/lib/tenant'
import type { Cart } from '@/lib/cart'
import Link from 'next/link'

const TURKISH_CITIES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya',
  'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik',
  'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum',
  'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir',
  'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul',
  'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kırıkkale',
  'Kırklareli', 'Kırşehir', 'Kilis', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa',
  'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize',
  'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ',
  'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak',
]

interface CheckoutFormProps {
  tenant: TenantContext
  cart: Cart
  loggedIn: boolean
}

export function CheckoutForm({ tenant, cart, loggedIn }: CheckoutFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [shippingCost, setShippingCost] = useState<number | undefined>(undefined)
  const [shippingOptions, setShippingOptions] = useState<Array<{ id: string; name: string; cost: number }>>([])
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    il: 'İstanbul',
    ilce: '',
    postalCode: '',
    paymentMethod: 'card',
    installment: '1',
    distanceSales: false,
    preInfo: false,
    kvkk: false,
    marketing: false,
    guest: !loggedIn,
  })

  const totals = computeOrderTotals(
    cart.items.map((i) => ({ price: i.price, quantity: i.quantity })),
    { taxRate: tenant.settings?.taxRate ?? 0.2, discountAmount, shippingCost }
  )

  useEffect(() => {
    fetch(`/api/shipping/quote?subtotal=${totals.subtotal - discountAmount}`)
      .then((r) => r.json())
      .then((data) => {
        setShippingOptions(data.options || [])
        if (data.options?.[0] && shippingCost === undefined) setShippingCost(data.options[0].cost)
      })
      .catch(() => null)
  }, [totals.subtotal, discountAmount])

  async function applyCoupon() {
    const res = await fetch('/api/coupons/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponCode, subtotal: cart.subtotal }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Kupon geçersiz')
      return
    }
    setDiscountAmount(data.discount)
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    try {
      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          items: cart.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
          couponCode: discountAmount ? couponCode : '',
          shippingCost: totals.shippingCost,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Sipariş oluşturulamadı')
        return
      }
      await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'clear' }) })
      if (data.requiresPayment) {
        router.push(`/checkout/payment?orderId=${data.orderId}&orderNumber=${data.orderNumber}`)
      } else {
        router.push(`/checkout/success?orderNumber=${data.orderNumber}`)
      }
    } catch {
      setError('Bir hata oluştu')
    } finally {
      setIsSubmitting(false)
    }
  }

  function updateField(field: string, value: string | boolean) {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {!loggedIn && (
          <p className="text-sm text-gray-600">
            Misafir olarak devam ediyorsunuz.{' '}
            <Link href="/account/register" className="underline">
              Üye ol
            </Link>{' '}
            veya{' '}
            <Link href="/login" className="underline">
              giriş yap
            </Link>
            .
          </p>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Teslimat Adresi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">Ad *</label>
                <Input required value={formData.firstName} onChange={(e) => updateField('firstName', e.target.value)} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">Soyad *</label>
                <Input required value={formData.lastName} onChange={(e) => updateField('lastName', e.target.value)} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">E-posta *</label>
                <Input type="email" required value={formData.email} onChange={(e) => updateField('email', e.target.value)} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">Telefon *</label>
                <Input required placeholder="5XX XXX XX XX" value={formData.phone} onChange={(e) => updateField('phone', e.target.value)} />
              </div>
            </div>
            <Input required value={formData.addressLine1} onChange={(e) => updateField('addressLine1', e.target.value)} placeholder="Mahalle, Sokak, No" />
            <Input value={formData.addressLine2} onChange={(e) => updateField('addressLine2', e.target.value)} placeholder="Daire, Kat" />
            <div className="grid gap-4 md:grid-cols-3">
              <select required className="rounded-md border px-3 py-2" value={formData.il} onChange={(e) => updateField('il', e.target.value)}>
                {TURKISH_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              <Input required placeholder="İlçe" value={formData.ilce} onChange={(e) => updateField('ilce', e.target.value)} />
              <Input required placeholder="Posta kodu" value={formData.postalCode} onChange={(e) => updateField('postalCode', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kargo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {shippingOptions.map((option) => (
              <label key={option.id} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3">
                <input
                  type="radio"
                  name="shipping"
                  checked={shippingCost === option.cost}
                  onChange={() => setShippingCost(option.cost)}
                />
                <span className="flex-1">{option.name}</span>
                <span>{option.cost === 0 ? 'Ücretsiz' : formatCurrency(option.cost, tenant.settings.currency)}</span>
              </label>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ödeme</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
              <input type="radio" name="paymentMethod" value="card" checked={formData.paymentMethod === 'card'} onChange={(e) => updateField('paymentMethod', e.target.value)} />
              <div className="flex-1">
                <p className="font-semibold">Kredi / banka kartı (3D Secure zorunlu)</p>
                <p className="text-sm text-gray-600">iyzico, PayTR veya Param. Kart bilgisi bu sitede tutulmaz.</p>
              </div>
            </label>
            {formData.paymentMethod === 'card' && (
              <div>
                <label className="mb-1 block text-xs">Taksit</label>
                <select className="rounded border px-2 py-1 text-sm" value={formData.installment} onChange={(e) => updateField('installment', e.target.value)}>
                  {[1, 2, 3, 6, 9, 12].map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? 'Tek çekim' : `${n} taksit`}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
              <input type="radio" name="paymentMethod" value="bank_transfer" checked={formData.paymentMethod === 'bank_transfer'} onChange={(e) => updateField('paymentMethod', e.target.value)} />
              <div>
                <p className="font-semibold">Havale / EFT</p>
                <p className="text-sm text-gray-600">Ödeme görünene kadar sipariş hazırlanmaz.</p>
              </div>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
              <input type="radio" name="paymentMethod" value="cash_on_delivery" checked={formData.paymentMethod === 'cash_on_delivery'} onChange={(e) => updateField('paymentMethod', e.target.value)} />
              <div>
                <p className="font-semibold">Kapıda ödeme</p>
                <p className="text-sm text-gray-600">Teslimatta nakit veya POS.</p>
              </div>
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Yasal onaylar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <label className="flex items-start gap-2">
              <input type="checkbox" required checked={formData.distanceSales} onChange={(e) => updateField('distanceSales', e.target.checked)} />
              <span>
                <Link href="/yasal/mesafeli-satis" className="underline" target="_blank">
                  Mesafeli satış sözleşmesi
                </Link>
                ni okudum, onaylıyorum.
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" required checked={formData.preInfo} onChange={(e) => updateField('preInfo', e.target.checked)} />
              <span>
                <Link href="/yasal/on-bilgilendirme" className="underline" target="_blank">
                  Ön bilgilendirme formu
                </Link>
                nu okudum, onaylıyorum.
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" required checked={formData.kvkk} onChange={(e) => updateField('kvkk', e.target.checked)} />
              <span>
                <Link href="/yasal/kvkk" className="underline" target="_blank">
                  KVKK aydınlatma metni
                </Link>
                ni okudum, kişisel verilerimin sipariş için işlenmesine açık rıza veriyorum.
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={formData.marketing} onChange={(e) => updateField('marketing', e.target.checked)} />
              <span>Kampanya e-posta/SMS (isteğe bağlı açık rıza)</span>
            </label>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-1">
        <Card className="sticky top-4">
          <CardHeader>
            <CardTitle>Sipariş Özeti</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 border-b pb-4">
              {cart.items.map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span>
                    {item.name} x{item.quantity}
                  </span>
                  <span>{formatCurrency(item.price * item.quantity, tenant.settings.currency)}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Kupon kodu" />
              <Button type="button" variant="outline" onClick={applyCoupon}>
                Uygula
              </Button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Ara Toplam</span>
                <span>{formatCurrency(totals.subtotal, tenant.settings.currency)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>İndirim</span>
                  <span>-{formatCurrency(discountAmount, tenant.settings.currency)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Kargo</span>
                <span>
                  {totals.shippingCost === 0 ? (
                    <Badge variant="success">Ücretsiz</Badge>
                  ) : (
                    formatCurrency(totals.shippingCost, tenant.settings.currency)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>KDV (%{Math.round((tenant.settings.taxRate ?? 0.2) * 100)})</span>
                <span>{formatCurrency(totals.taxAmount, tenant.settings.currency)}</span>
              </div>
            </div>
            <div className="border-t pt-4">
              <div className="flex justify-between text-lg font-bold">
                <span>Toplam</span>
                <span>{formatCurrency(totals.total, tenant.settings.currency)}</span>
              </div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
              style={{ backgroundColor: tenant.settings.primaryColor, color: tenant.settings.secondaryColor }}
            >
              {isSubmitting ? 'İşleniyor...' : formData.paymentMethod === 'card' ? '3D Secure ile öde' : 'Siparişi oluştur'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  )
}
