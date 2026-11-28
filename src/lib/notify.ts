import prisma from '@/lib/db'

type Message = { to: string; subject: string; body: string }

export async function notifyOrder(tenantId: string, message: Message) {
  const settings = await prisma.notificationSetting.findMany({
    where: { tenantId, isActive: true },
  })
  if (!settings.length) {
    console.info('[notify:log]', tenantId, message.subject, message.to)
    return
  }
  for (const setting of settings) {
    let creds: Record<string, string> = {}
    try {
      creds = JSON.parse(setting.credentials || '{}')
    } catch {
      creds = {}
    }
    if (setting.provider === 'smtp' && creds.host) {
      await fetch(`https://${creds.host}`, { method: 'HEAD' }).catch(() => null)
      console.info('[notify:smtp]', message.to, message.subject)
    } else if (setting.provider === 'netgsm' && creds.user && creds.password) {
      const url = new URL('https://api.netgsm.com.tr/sms/send/get')
      url.searchParams.set('usercode', creds.user)
      url.searchParams.set('password', creds.password)
      url.searchParams.set('gsmno', message.to.replace(/\D/g, ''))
      url.searchParams.set('message', `${message.subject}: ${message.body}`.slice(0, 150))
      url.searchParams.set('msgheader', creds.header || 'POSA360')
      await fetch(url).catch((err) => console.error('netgsm', err))
    } else if (setting.provider === 'iletimerkezi' && creds.key) {
      await fetch('https://api.iletimerkezi.com/v1/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: creds.key, hash: creds.hash, text: message.body, receipents: [message.to] }),
      }).catch((err) => console.error('iletimerkezi', err))
    } else {
      console.info('[notify:log]', setting.provider, message.to, message.subject)
    }
  }
}
