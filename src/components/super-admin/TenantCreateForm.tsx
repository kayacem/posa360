'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Plan = { slug: string; name: string; monthlyPrice: number; yearlyPrice: number }

export function TenantCreateForm({ leadId }: { leadId?: string }) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [plans, setPlans] = useState<Plan[]>([])
  const [error, setError] = useState('')
  const [created, setCreated] = useState<{ slug: string; email: string; password: string } | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    customDomain: '',
    companyName: '',
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    taxNumber: '',
    plan: 'baslangic',
    password: '',
  })

  useEffect(() => {
    fetch('/api/app/plans')
      .then((r) => r.json())
      .then((data) => {
        setPlans(data.plans || [])
        if (!leadId && data.plans?.[0]?.slug) {
          setFormData((prev) => ({ ...prev, plan: prev.plan || data.plans[0].slug }))
        }
      })
      .catch(() => undefined)
  }, [leadId])

  useEffect(() => {
    if (!leadId) return
    fetch('/api/super-admin/leads')
      .then((r) => r.json())
      .then((data) => {
        const lead = (data.leads || []).find((row: { id: string }) => row.id === leadId)
        if (!lead) return
        const slug = String(lead.company || lead.name || '')
          .toLowerCase()
          .replace(/ğ/g, 'g')
          .replace(/ü/g, 'u')
          .replace(/ş/g, 's')
          .replace(/ı/g, 'i')
          .replace(/ö/g, 'o')
          .replace(/ç/g, 'c')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
        setFormData((prev) => ({
          ...prev,
          name: lead.company || lead.name || '',
          slug: slug.slice(0, 32),
          companyName: lead.company || '',
          contactPerson: lead.name || '',
          contactEmail: lead.email || '',
          contactPhone: lead.phone || '',
          plan: lead.planSlug || prev.plan,
        }))
      })
      .catch(() => undefined)
  }, [leadId])

  function updateField(field: string, value: string) {
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'name' && !prev.slug) {
        next.slug = value
          .toLowerCase()
          .replace(/ğ/g, 'g')
          .replace(/ü/g, 'u')
          .replace(/ş/g, 's')
          .replace(/ı/g, 'i')
          .replace(/ö/g, 'o')
          .replace(/ç/g, 'c')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      }
      return next
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    try {
      const response = await fetch('/api/super-admin/tenants/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, leadId }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Kurulum başarısız')
      setCreated({ slug: data.slug, email: data.email, password: data.password })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kurulum başarısız')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (created) {
    return (
      <div className="space-y-3 rounded-xl border bg-teal-50 p-4 text-sm">
        <p className="font-semibold">Mağaza kuruldu. Giriş bilgisi müşteriye iletilir.</p>
        <p>
          Adres: <strong>{created.slug}.posa360.com/login</strong>
        </p>
        <p>
          E-posta: <strong>{created.email}</strong>
        </p>
        <p>
          Şifre: <strong>{created.password}</strong>
        </p>
        <Button type="button" onClick={() => router.push('/super-admin/tenants')}>
          Tenant listesi
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {leadId && <p className="text-sm text-teal-800">Başvurudan dolduruldu. Deneme yok; ödenen 30 gün bağlanır.</p>}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Mağaza</h3>
        <div>
          <label className="mb-2 block text-sm font-medium">Mağaza adı *</label>
          <Input required value={formData.name} onChange={(e) => updateField('name', e.target.value)} />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Subdomain *</label>
          <div className="flex items-center gap-2">
            <Input required pattern="[a-z0-9-]+" value={formData.slug} onChange={(e) => updateField('slug', e.target.value)} />
            <span className="text-sm text-gray-500">.posa360.com</span>
          </div>
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Özel domain</label>
          <Input value={formData.customDomain} onChange={(e) => updateField('customDomain', e.target.value)} />
        </div>
      </div>

      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold">Yetkili</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Input placeholder="Firma" value={formData.companyName} onChange={(e) => updateField('companyName', e.target.value)} />
          <Input placeholder="Yetkili" value={formData.contactPerson} onChange={(e) => updateField('contactPerson', e.target.value)} />
          <Input type="email" required placeholder="E-posta (giriş)" value={formData.contactEmail} onChange={(e) => updateField('contactEmail', e.target.value)} />
          <Input placeholder="Telefon" value={formData.contactPhone} onChange={(e) => updateField('contactPhone', e.target.value)} />
        </div>
        <Input placeholder="VKN" value={formData.taxNumber} onChange={(e) => updateField('taxNumber', e.target.value)} />
        <Input placeholder="İlk şifre (boşsa üretilir)" value={formData.password} onChange={(e) => updateField('password', e.target.value)} />
      </div>

      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold">Paket</h3>
        <select className="w-full rounded-md border px-3 py-2" value={formData.plan} onChange={(e) => updateField('plan', e.target.value)}>
          {plans.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name} · {p.monthlyPrice} TL / 30 gün
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-4 pt-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          İptal
        </Button>
        <Button type="submit" disabled={isSubmitting} className="flex-1">
          {isSubmitting ? 'Kuruluyor...' : 'Panelden kur'}
        </Button>
      </div>
    </form>
  )
}
