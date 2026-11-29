import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json(
    { error: 'Kurulum kaydı kapalı. Siteden paket başvurusu ve ödeme alınır; kurulumu panelden biz yaparız.' },
    { status: 410 }
  )
}
