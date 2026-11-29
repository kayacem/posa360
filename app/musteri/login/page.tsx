import type { Metadata } from 'next'
import { LoginScreen } from '../../login/LoginScreen'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Giriş Yap | POSA360',
}

export default async function MusteriLoginPage() {
  return <LoginScreen />
}
