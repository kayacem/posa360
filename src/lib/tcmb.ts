import prisma from '@/lib/db'

export async function pullTcmb(tenantId: string, date = new Date()) {
  const url = 'https://www.tcmb.gov.tr/kurlar/today.xml'
  const res = await fetch(url, { next: { revalidate: 3600 } }).catch(() => null)
  if (!res?.ok) throw new Error('TCMB kuru alınamadı')
  const xml = await res.text()
  const currencies = [...xml.matchAll(/<Currency CurrencyCode="([A-Z]+)"[\s\S]*?<ForexBuying>([^<]*)<\/ForexBuying>[\s\S]*?<ForexSelling>([^<]*)<\/ForexSelling>[\s\S]*?<BanknoteBuying>([^<]*)<\/BanknoteBuying>[\s\S]*?<BanknoteSelling>([^<]*)<\/BanknoteSelling>/g)]
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  let n = 0
  for (const m of currencies) {
    const code = m[1]
    const buying = Number(m[2].replace(',', '.')) || 0
    const selling = Number(m[3].replace(',', '.')) || 0
    if (!buying) continue
    await prisma.accFxRate.upsert({
      where: { tenantId_date_currency: { tenantId, date: day, currency: code } },
      update: { buying, selling, effectiveBuying: Number(m[4].replace(',', '.')) || buying, effectiveSelling: Number(m[5].replace(',', '.')) || selling },
      create: {
        tenantId,
        date: day,
        currency: code,
        buying,
        selling,
        effectiveBuying: Number(m[4].replace(',', '.')) || buying,
        effectiveSelling: Number(m[5].replace(',', '.')) || selling,
      },
    })
    n++
  }
  return n
}
