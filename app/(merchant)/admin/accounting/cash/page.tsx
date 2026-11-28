import { getTenantContext } from '@/lib/tenant'
import { ensureAccounting, trialBalance } from '@/lib/accounting'
import prisma from '@/lib/db'
import { AccForm } from '@/components/accounting/AccForm'
import { formatCurrency } from '@/lib/utils'

export default async function CashPage() {
  const tenant = await getTenantContext()
  if (!tenant) return <div>Mağaza yok</div>
  await ensureAccounting(tenant.id)
  const [cash, statements, tb] = await Promise.all([
    prisma.accCashAccount.findMany({ where: { tenantId: tenant.id } }),
    prisma.accBankStatement.findMany({
      where: { tenantId: tenant.id },
      include: { lines: true },
      orderBy: { importedAt: 'desc' },
      take: 8,
    }),
    trialBalance(tenant.id),
  ])
  const bal = (code: string) => tb.find((r) => r.code === code)?.balance || 0
  return (
    <div>
      <h1 className="text-2xl font-bold">Kasa ve banka</h1>
      <p className="text-sm text-slate-500">Çoklu kasa/banka/POS, virman, ekstre CSV/MT940, otomatik eşleştirme, komisyon.</p>
      <ul className="mt-3 grid gap-3 md:grid-cols-3">
        {cash.map((c) => (
          <li key={c.id} className="rounded-2xl border bg-white p-4 text-sm">
            <strong>
              {c.name} · {c.kind}
            </strong>
            <p>
              {c.accountCode} · {formatCurrency(bal(c.accountCode))} · {c.currency}
            </p>
            {c.iban && <p className="font-mono text-xs">{c.iban}</p>}
            {c.kind === 'POS' && <p>Komisyon %{Math.round(c.posCommissionRate * 1000) / 10} · bloke {formatCurrency(c.blockedAmount)}</p>}
          </li>
        ))}
      </ul>
      <AccForm url="/api/accounting/ops" body={{ action: 'cash' }} label="Hesap ekle">
        <select name="kind" className="rounded border px-2 py-2">
          <option value="CASH">Kasa</option>
          <option value="BANK">Banka</option>
          <option value="POS">POS</option>
        </select>
        <input name="name" required placeholder="Ad" className="rounded border px-2 py-2" />
        <input name="accountCode" required placeholder="100/102/108" className="rounded border px-2 py-2" />
        <input name="iban" placeholder="IBAN" className="rounded border px-2 py-2" />
        <input name="bankName" placeholder="Banka adı" className="rounded border px-2 py-2" />
        <input name="posCommissionRate" type="number" step="0.001" placeholder="POS komisyon" className="rounded border px-2 py-2" />
      </AccForm>
      <AccForm url="/api/accounting/ops" body={{ action: 'transfer' }} label="Virman">
        <input name="fromCode" placeholder="Çıkış hesap kodu" className="rounded border px-2 py-2" />
        <input name="toCode" placeholder="Giriş hesap kodu" className="rounded border px-2 py-2" />
        <input name="amount" type="number" step="0.01" placeholder="Tutar" className="rounded border px-2 py-2" />
        <input name="description" placeholder="Açıklama" className="rounded border px-2 py-2" />
      </AccForm>
      <AccForm url="/api/accounting/ops" body={{ action: 'bank-import', autoMatch: true }} label="Ekstre içe aktar">
        <select name="cashId" className="rounded border px-2 py-2">
          {cash.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="source" className="rounded border px-2 py-2">
          <option value="CSV">CSV</option>
          <option value="MT940">MT940</option>
        </select>
        <textarea name="csv" placeholder="tarih;tutar;açıklama;ref" className="rounded border px-2 py-2 sm:col-span-3 min-h-[80px]" />
      </AccForm>
      <ul className="mt-4 text-sm">
        {statements.map((s) => (
          <li key={s.id} className="border-b py-2">
            {s.source} · {s.lines.length} satır · eşleşen {s.lines.filter((l) => l.matchedVoucherId).length}
          </li>
        ))}
      </ul>
    </div>
  )
}
