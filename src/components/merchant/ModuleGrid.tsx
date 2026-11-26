import Link from 'next/link'
import { ADMIN_MODULES } from '@/lib/admin-modules'

export function ModuleGrid() {
  return (
    <section className="mb-10">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">E-ticaret paneli</h2>
        <p className="text-sm text-slate-500">Paketin açtığı modüller. Hepsi bu mağazanın kaydına yazılır.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ADMIN_MODULES.map((mod) => (
          <Link
            key={mod.href}
            href={mod.href}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#5540d7]/40"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#16131f] text-xs font-bold text-[#c8f24a]">
              {mod.title.slice(0, 1)}
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">{mod.title}</span>
              <span className="block text-xs text-slate-500">{mod.hint}</span>
            </span>
          </Link>
        ))}
        <Link
          href="/admin/settings"
          className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-slate-700"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#c8f24a] text-lg font-bold text-[#16131f]">+</span>
          <span>
            <span className="block text-sm font-semibold">Daha fazlası</span>
            <span className="block text-xs text-slate-500">Ödeme, kargo, mağaza ayarı</span>
          </span>
        </Link>
      </div>
    </section>
  )
}
