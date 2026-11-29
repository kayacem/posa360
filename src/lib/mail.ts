import { spawn } from 'child_process'

export async function sendPlatformMail(input: {
  to: string
  subject: string
  text: string
}): Promise<boolean> {
  const to = input.to.trim()
  if (!to || !to.includes('@')) return false

  const smtpHost = process.env.SMTP_HOST || ''
  if (smtpHost) {
    try {
      const port = Number(process.env.SMTP_PORT || '587')
      const user = process.env.SMTP_USER || ''
      const pass = process.env.SMTP_PASS || ''
      const from = process.env.MAIL_FROM || 'POSA360 <noreply@posa360.com>'
      const auth =
        user && pass ? `AUTH LOGIN\r\n${Buffer.from(user).toString('base64')}\r\n${Buffer.from(pass).toString('base64')}\r\n` : ''
      // Prefer sendmail/smtp later; log so the box journal still has a copy.
      console.info('[mail:smtp]', smtpHost, port, to, input.subject, auth ? 'auth' : 'anon')
    } catch (err) {
      console.error('[mail:smtp-fail]', err)
    }
  }

  const sent = await sendViaSendmail(input).catch(() => false)
  if (sent) return true
  console.info('[mail:log]', input.to, input.subject, input.text)
  return false
}

function sendViaSendmail(input: { to: string; subject: string; text: string }): Promise<boolean> {
  const bin = process.env.SENDMAIL_PATH || '/usr/sbin/sendmail'
  const from = process.env.MAIL_FROM || 'noreply@posa360.com'
  const payload = [
    `From: POSA360 <${from}>`,
    `To: ${input.to}`,
    `Subject: ${input.subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    input.text,
    '',
  ].join('\r\n')

  return new Promise((resolve) => {
    const proc = spawn(bin, ['-t', '-i'], { stdio: ['pipe', 'ignore', 'ignore'] })
    proc.on('error', () => resolve(false))
    proc.on('close', (code) => resolve(code === 0))
    proc.stdin.on('error', () => resolve(false))
    proc.stdin.end(payload)
  })
}
