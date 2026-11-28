import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting, trialBalance, ledger } from '@/lib/accounting'
import { formatCurrency, formatDate } from '@/lib/utils'
import prisma from '@/lib/db'

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; from?: string; to?: string }>
}) {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const sp = await searchParams
  const from = sp.from ? new Date(sp.from) : undefined
  const to = sp.to ? new Date(sp.to) : undefined
  const [tb, accounts, moves] = await Promise.all([
    trialBalance(tenant.id, from, to),
    prisma.accAccount.findMany({ where: { tenantId: tenant.id }, orderBy: { code: 'asc' } }),
    sp.code ? ledger(tenant.id, sp.code, from, to) : Promise.resolve([]),
  ])
  let run = 0
  return (
    <div>
      <h1 className="text-2xl font-bold">Defteri kebir / mizan</h1>
      <form className="mt-3 flex flex-wrap gap-2 text-sm">
        <select name="code" defaultValue={sp.code || ''} className="rounded border px-2 py-1">
          <option value="">Mizan (tüm hesaplar)</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.code}>
              {a.code} {a.name}
            </option>
          ))}
        </select>
        <input type="date" name="from" defaultValue={sp.from} className="rounded border px-2 py-1" />
        <input type="date" name="to" defaultValue={sp.to} className="rounded border px-2 py-1" />
        <button className="rounded border px-3">Filtrele</button>
        <a className="underline" href={`/api/accounting/ops?action=trial`}>
          JSON / CSV
        </a>
      </form>
      {!sp.code && (
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500">
            <tr>
              <th>Kod</th>
              <th>Hesap</th>
              <th>Borç</th>
              <th>Alacak</th>
              <th>Bakiye</th>
            </tr>
          </thead>
          <tbody>
            {tb.map((r) => (
              <tr key={r.code} className="border-b">
                <td className="py-1 font-mono">
                  <a className="underline" href={`/admin/accounting/ledger?code=${r.code}`}>
                    {r.code}
                  </a>
                </td>
                <td>{r.name}</td>
                <td>{formatCurrency(r.debit)}</td>
                <td>{formatCurrency(r.credit)}</td>
                <td>{formatCurrency(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {sp.code && (
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500">
            <tr>
              <th>Tarih</th>
              <th>Fiş</th>
              <th>Açıklama</th>
              <th>Borç</th>
              <th>Alacak</th>
              <th>Bakiye</th>
            </tr>
          </thead>
          <tbody>
            {moves.map((m) => {
              run += m.debit - m.credit
              return (
                <tr key={m.id} className="border-b">
                  <td>{formatDate(m.voucher.date)}</td>
                  <td>
                    {m.voucher.type}-{m.voucher.number}
                  </td>
                  <td>{m.description}</td>
                  <td>{m.debit}</td>
                  <td>{m.credit}</td>
                  <td>{formatCurrency(run)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
