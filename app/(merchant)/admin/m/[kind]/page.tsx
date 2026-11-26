import Link from 'next/link'
import { notFound } from 'next/navigation'
import prisma from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { isRecordKind, RECORD_LABEL } from '@/lib/admin-modules'
import { createMerchantRecord } from '../../actions'
import { formatCurrency } from '@/lib/utils'

export default async function MerchantRecordPage({
  params,
}: {
  params: Promise<{ kind: string }>
}) {
  const { kind } = await params
  if (!isRecordKind(kind)) notFound()
  const tenant = await getTenantContext()
  if (!tenant || tenant.type !== 'merchant-admin') return <div>Mağaza bulunamadı</div>

  const meta = RECORD_LABEL[kind]
  const rows = await prisma.merchantRecord.findMany({
    where: { tenantId: tenant.id, kind },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-[#5540d7]">← Modüller</Link>
      <h1 className="mt-2 text-2xl font-bold">{meta.title}</h1>
      <form action={createMerchantRecord} className="mt-6 grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-4">
        <input type="hidden" name="kind" value={kind} />
        <input name="title" required placeholder={`${meta.noun} adı`} className="rounded-xl border px-3 py-2 text-sm sm:col-span-1" />
        <input name="detail" placeholder="Açıklama" className="rounded-xl border px-3 py-2 text-sm sm:col-span-2" />
        {meta.amount ? (
          <input name="amount" inputMode="decimal" placeholder="Tutar" className="rounded-xl border px-3 py-2 text-sm" />
        ) : (
          <span />
        )}
        <button className="rounded-xl bg-[#16131f] px-4 py-2 text-sm font-semibold text-[#c8f24a] sm:col-span-4 sm:w-fit">Kaydet</button>
      </form>
      <div className="mt-6 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Kayıt</th>
              <th className="px-4 py-3">Açıklama</th>
              {meta.amount && <th className="px-4 py-3">Tutar</th>}
              <th className="px-4 py-3">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3 font-medium">{row.title}</td>
                <td className="px-4 py-3 text-slate-600">{row.detail || '—'}</td>
                {meta.amount && <td className="px-4 py-3">{row.amount == null ? '—' : formatCurrency(row.amount)}</td>}
                <td className="px-4 py-3">{row.status === 'OPEN' ? 'Açık' : row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="px-4 py-10 text-center text-slate-500">Henüz kayıt yok.</p>}
      </div>
    </div>
  )
}
