import { LinkedNote } from '@/components/workspace/LinkedNote'

export default function FaturaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <LinkedNote
        text="E-ticaret siparişi ve adisyon kapanışı buradan e-belgeye bağlanır."
        to={['eticaret', 'adisyon', 'muhasebe']}
      />
      {children}
    </div>
  )
}
