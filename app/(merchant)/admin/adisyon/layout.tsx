import { AdisyonNav } from '@/components/adisyon/AdisyonNav'

export default function AdisyonLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Adisyon · Posa</p>
      <AdisyonNav />
      {children}
    </div>
  )
}
