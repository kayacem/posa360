import Link from 'next/link'
import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting, partnerBalance } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm } from '@/components/accounting/AccForm'
import { formatCurrency } from '@/lib/utils'

export default async function PartnersPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const rows = await prisma.accPartner.findMany({ where: { tenantId: tenant.id }, orderBy: { title: 'asc' } })
  const bals = await Promise.all(rows.map((r) => partnerBalance(tenant.id, r.id).catch(() => ({ balance: 0 }))))
  return (
    <div>
      <h1 className="text-2xl font-bold">Cari hesaplar</h1>
      <p className="text-sm text-slate-500">Müşteri 120, tedarikçi 320. Risk limiti, vade, BA/BS ve yaşlandırma ekstrede.</p>
      <AccForm url="/api/accounting/partners" label="Cari kart">
        <select name="kind" className="rounded border px-2 py-2">
          <option value="CUSTOMER">Müşteri</option>
          <option value="SUPPLIER">Tedarikçi</option>
          <option value="BOTH">Her ikisi</option>
        </select>
        <input name="title" required placeholder="Unvan" className="rounded border px-2 py-2" />
        <input name="taxOffice" placeholder="Vergi dairesi" className="rounded border px-2 py-2" />
        <input name="vkn" placeholder="VKN" className="rounded border px-2 py-2" />
        <input name="tckn" placeholder="TCKN" className="rounded border px-2 py-2" />
        <input name="email" placeholder="E-posta" className="rounded border px-2 py-2" />
        <input name="phone" placeholder="Telefon" className="rounded border px-2 py-2" />
        <input name="iban" placeholder="IBAN" className="rounded border px-2 py-2" />
        <input name="bankName" placeholder="Banka" className="rounded border px-2 py-2" />
        <input name="paymentTermDays" type="number" placeholder="Vade gün" className="rounded border px-2 py-2" />
        <input name="riskLimit" type="number" placeholder="Risk limiti" className="rounded border px-2 py-2" />
        <input name="accountCode" placeholder="Hesap 120/320" defaultValue="120" className="rounded border px-2 py-2" />
        <input name="address" placeholder="Adres" className="rounded border px-2 py-2 sm:col-span-3" />
      </AccForm>
      <ul className="mt-4 divide-y rounded-2xl border bg-white">
        {rows.map((r, i) => (
          <li key={r.id} className="flex justify-between px-4 py-3 text-sm">
            <Link href={`/admin/accounting/partners/${r.id}`} className="underline">
              {r.title} · {r.kind} · {r.vkn || r.tckn || '—'}
            </Link>
            <span>{formatCurrency(bals[i]?.balance || 0)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
