import { StockNav } from '@/components/stock/StockNav'

export default function StockLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Stok takip</p>
      <StockNav />
      {children}
    </div>
  )
}
