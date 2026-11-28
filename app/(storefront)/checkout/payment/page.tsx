'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, CreditCard } from 'lucide-react'

export default function PaymentPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderId = searchParams?.get('orderId') || ''
  const orderNumber = searchParams?.get('orderNumber') || ''
  const failed = searchParams?.get('failed') === '1'
  const [error, setError] = useState(failed ? 'Ödeme doğrulanamadı. Tekrar deneyin.' : '')
  const [iframeUrl, setIframeUrl] = useState('')
  const [loading, setLoading] = useState(!failed)

  async function startPayment() {
    setLoading(true)
    setError('')
    const res = await fetch('/api/payments/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Ödeme başlatılamadı')
      setLoading(false)
      return
    }
    if (data.alreadyPaid) {
      router.push(`/checkout/success?orderNumber=${data.orderNumber}`)
      return
    }
    if (data.iframeUrl) {
      setIframeUrl(data.iframeUrl)
      setLoading(false)
      return
    }
    if (data.paymentUrl && data.fields) {
      const form = document.createElement('form')
      form.method = 'POST'
      form.action = data.paymentUrl
      Object.entries(data.fields as Record<string, string>).forEach(([key, value]) => {
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = key
        input.value = value
        form.appendChild(input)
      })
      document.body.appendChild(form)
      form.submit()
      return
    }
    if (data.paymentUrl) {
      window.location.href = data.paymentUrl
      return
    }
    setError('Ödeme sağlayıcısı yanıt vermedi')
    setLoading(false)
  }

  useEffect(() => {
    if (!failed && orderId) startPayment()
  }, [orderId, failed])

  useEffect(() => {
    if (!iframeUrl || !orderId || !orderNumber) return
    const t = setInterval(async () => {
      const res = await fetch(`/api/payments/status?orderId=${orderId}&orderNumber=${encodeURIComponent(orderNumber)}`)
      const data = await res.json()
      if (data.paymentStatus === 'PAID') {
        router.push(`/checkout/success?orderNumber=${orderNumber}`)
      }
      if (data.paymentStatus === 'FAILED') {
        setError('Banka ödemeyi onaylamadı.')
      }
    }, 3000)
    return () => clearInterval(t)
  }, [iframeUrl, orderId, orderNumber, router])

  return (
    <div className="container mx-auto px-4 py-16">
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <CardTitle className="text-center">
            <CreditCard className="mx-auto mb-4 h-12 w-12 text-blue-600" />
            3D Secure ödeme
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-sm text-gray-500">
            Sipariş: <strong>{orderNumber}</strong>. Ödeme onayı yalnızca banka/POS bildirimi (webhook) ile işlenir.
          </p>
          {loading && (
            <div>
              <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-blue-600" />
              <p>3D Secure oturumu açılıyor…</p>
            </div>
          )}
          {iframeUrl && (
            <iframe title="PayTR 3D Secure" src={iframeUrl} className="h-[640px] w-full rounded border" />
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {(failed || error) && (
            <Button onClick={startPayment} className="w-full">
              Ödemeyi tekrar dene
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
