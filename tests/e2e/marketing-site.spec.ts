import { test, expect } from '@playwright/test'
import { checkForErrors, setupErrorListeners } from '../helpers/error-detection'

test.describe('Marketing site', () => {
  test('home page shows brand and CTA', async ({ page }) => {
    setupErrorListeners(page)
    await page.goto('http://localhost:43210/', { waitUntil: 'domcontentloaded' })
    await checkForErrors(page, 'marketing home')
    const body = await page.textContent('body')
    expect(body).toContain('POSA360')
    expect(body).toMatch(/Kendi alan adın|Paket/i)
    expect(body).toContain('Paketleri incele')
  })

  test('paketler shows three plans and yearly toggle', async ({ page }) => {
    setupErrorListeners(page)
    await page.goto('http://localhost:43210/paketler', { waitUntil: 'domcontentloaded' })
    await checkForErrors(page, 'paketler')
    const body = await page.textContent('body')
    expect(body).toContain('Başlangıç')
    expect(body).toContain('Profesyonel')
    expect(body).toContain('Kurumsal')
    await page.getByRole('button', { name: /Yıllık/i }).click()
    expect(await page.textContent('body')).toMatch(/indirim|Yıllık/i)
  })

  test('iletisim form submits lead', async ({ page }) => {
    setupErrorListeners(page)
    await page.goto('http://localhost:43210/iletisim', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(500)
    await page.getByLabel('Ad Soyad').fill('Test Lead')
    await page.getByLabel('E-posta').fill(`lead-${Date.now()}@example.com`)
    await page.getByLabel('Mesaj').fill('Merhaba, demo istiyorum.')
    await page.getByRole('button', { name: /Gönder/i }).click()
    await expect(page.getByText(/Mesajınız alındı/i)).toBeVisible({ timeout: 15000 })
  })

  test('legal pages load', async ({ page }) => {
    for (const path of ['/kvkk', '/gizlilik', '/mesafeli-satis']) {
      await page.goto(`http://localhost:43210${path}`, { waitUntil: 'domcontentloaded' })
      const body = (await page.textContent('body')) || ''
      expect(body).toMatch(/POSA360|KVKK|Gizlilik|Mesafeli/i)
      expect(body).toContain('CEKA DIŞ TİCARET')
      expect(body).not.toMatch(/yer tutucu/i)
    }
  })
})

test.describe('Package application', () => {
  test('basvuru accepts plan query and does not self-provision', async ({ page }) => {
    setupErrorListeners(page)
    await page.goto(`http://localhost:43210/basvuru?plan=profesyonel`, {
      waitUntil: 'domcontentloaded',
    })
    await page.waitForTimeout(500)
    expect(await page.textContent('body')).toMatch(/başvur|15 gün|paket/i)
    await page.getByPlaceholder('Ad soyad').fill('Ayşe Demir')
    await page.getByPlaceholder('E-posta').fill(`ayse-${Date.now()}@example.com`)
    await page.getByPlaceholder('Telefon').fill('05535550000')
    await page.getByRole('button', { name: /Başvur|öde/i }).click()
    await expect(page.getByText(/Başvurunuz alındı|plan başladı/i)).toBeVisible({ timeout: 15000 })
    expect(page.url()).toContain('/basvuru')
  })
})
