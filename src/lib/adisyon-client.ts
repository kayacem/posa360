export async function adisyonApi<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/adisyon/p${path.startsWith('/') ? path : `/${path}`}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(
      (typeof data.message === 'string' && data.message) ||
        data.error ||
        'Adisyon isteği başarısız'
    )
  }
  return data as T
}

export async function adisyonSession() {
  const res = await fetch('/api/adisyon/session')
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || data.message || 'Adisyon oturumu açılamadı')
  return data as {
    slug: string
    publicUrl: string
    qrMenuUrl: string
    adminPin: string
    branchId: number
    name: string
  }
}

export function money(n: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(n) || 0)
}
