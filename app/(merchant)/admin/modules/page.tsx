import { ModuleGrid } from '@/components/merchant/ModuleGrid'

export default function ModulesPage() {
  return (
    <div>
      <h1 className="mb-1 text-3xl font-semibold tracking-tight">Yönet</h1>
      <p className="mb-6 text-sm text-neutral-500">Mağazanın bütün modülleri.</p>
      <ModuleGrid />
    </div>
  )
}
