import { AccNav } from '@/components/accounting/AccNav'

export default function AccountingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Muhasebe</p>
      <AccNav />
      {children}
    </div>
  )
}
