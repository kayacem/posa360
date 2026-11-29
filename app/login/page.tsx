import type { Metadata } from 'next'
import { LoginScreen } from './LoginScreen'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Giriş Yap | POSA360',
}

export default async function LoginPage() {
  return <LoginScreen />
}
