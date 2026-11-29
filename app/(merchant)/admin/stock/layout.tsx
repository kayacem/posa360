import { LinkedNote } from '@/components/workspace/LinkedNote'

export default function StockLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <LinkedNote
        text="Adisyon kapanınca stok düşer; e-ticaret satışı aynı kartı kullanır."
        to={['adisyon', 'eticaret']}
      />
      {children}
    </div>
  )
}
