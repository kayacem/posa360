'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function LeadStatusButtons({
  id,
  paymentStatus,
  tenantId,
}: {
  id: string
  paymentStatus?: string
  tenantId?: string | null
}) {
  const router = useRouter()
  async function patch(body: Record<string, string>) {
    await fetch('/api/super-admin/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    })
    router.refresh()
  }
  return (
    <div className="flex flex-col gap-1">
      {paymentStatus !== 'PAID' && (
        <Button size="sm" onClick={() => patch({ action: 'paid' })}>
          Ödemeyi onayla · 30 gün başlat
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={() => patch({ status: 'CONTACTED' })}>
        Arandı
      </Button>
      {!tenantId && (
        <Link href={`/super-admin/tenants/new?lead=${id}`} className="text-xs font-semibold text-teal-700 underline">
          Panelden kur
        </Link>
      )}
      {tenantId && (
        <Link href={`/super-admin/tenants/${tenantId}`} className="text-xs underline">
          Mağaza
        </Link>
      )}
    </div>
  )
}
