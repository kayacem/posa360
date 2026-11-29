import { LinkedNote } from '@/components/workspace/LinkedNote'

export default function EticaretLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <LinkedNote
        text="Ürün stoğu stok.posa ile ortak; satış faturası muhasebeye düşer."
        to={['stok', 'fatura', 'muhasebe']}
      />
      {children}
    </div>
  )
}
