import { LinkedNote } from '@/components/workspace/LinkedNote'

export default function AccountingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <LinkedNote
        text="Sipariş, adisyon ve stok alışları bu hesaba fiş düşer."
        to={['fatura', 'eticaret', 'adisyon', 'stok']}
      />
      {children}
    </div>
  )
}
