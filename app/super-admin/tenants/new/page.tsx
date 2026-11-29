import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import { TenantCreateForm } from '@/components/super-admin/TenantCreateForm'

export default async function NewTenantPage({
  searchParams,
}: {
  searchParams: Promise<{ lead?: string }>
}) {
  const { lead } = await searchParams
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-4">
          <Link href="/super-admin/tenants">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Geri
            </Button>
          </Link>
          <h1 className="ml-4 text-2xl font-bold">Panelden mağaza kur</h1>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Kurulum</CardTitle>
          </CardHeader>
          <CardContent>
            <TenantCreateForm leadId={lead} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
