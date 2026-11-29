import { LinkedNote } from '@/components/workspace/LinkedNote'

export default function AdisyonLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <LinkedNote
        text="Menü ürünleri stok kartlarından gelir; kapanan adisyon fatura ve muhasebeye işler."
        to={['stok', 'fatura', 'muhasebe']}
      />
      {children}
    </div>
  )
}
