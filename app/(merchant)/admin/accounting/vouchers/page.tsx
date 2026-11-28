import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting } from '@/lib/accounting'
import prisma from '@/lib/db'
import { formatDate, formatCurrency } from '@/lib/utils'
import { VoucherForm } from '@/components/accounting/VoucherForm'
import { AccButton } from '@/components/accounting/AccForm'

export default async function VouchersPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const [accounts, vouchers] = await Promise.all([
    prisma.accAccount.findMany({ where: { tenantId: tenant.id, isActive: true }, orderBy: { code: 'asc' } }),
    prisma.accVoucher.findMany({
      where: { tenantId: tenant.id },
      include: { lines: { include: { account: true } } },
      orderBy: [{ date: 'desc' }, { number: 'desc' }],
      take: 80,
    }),
  ])
  return (
    <div>
      <h1 className="text-2xl font-bold">Yevmiye fişleri</h1>
      <p className="text-sm text-slate-500">
        Mahsup / tahsilat / tediye / açılış / kapanış. Borç = alacak. Numara boşluksuz ardışık. Silinmez, ters kayıt.
      </p>
      <VoucherForm accounts={accounts.map((a) => ({ code: a.code, name: a.name }))} />
      <ul className="mt-6 space-y-3">
        {vouchers.map((v) => {
          const d = v.lines.reduce((s, l) => s + l.debit, 0)
          return (
            <li key={v.id} className="rounded-2xl border bg-white p-4 text-sm">
              <div className="flex justify-between">
                <strong>
                  {v.type}-{v.number} · {formatDate(v.date)} · {v.status}
                </strong>
                <span>{formatCurrency(d)}</span>
              </div>
              <p>{v.description}</p>
              {v.lines.map((l) => (
                <p key={l.id} className="font-mono text-xs">
                  {l.account.code} {l.account.name} B {l.debit} A {l.credit}
                </p>
              ))}
              {v.status === 'POSTED' && !v.reversedOfId && (
                <AccButton url="/api/accounting/vouchers" body={{ action: 'reverse', id: v.id }} label="Ters kayıt" />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
