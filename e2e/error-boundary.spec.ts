import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// A malformed backend response crashes the Transactions page while it
// renders. The owner must get a readable, accessible way out.

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme, permissions: ['clipboard-read', 'clipboard-write'] })

    test('a crashed page shows an accessible fallback and recovers on retry', async ({ page }, testInfo) => {
      let malformed = true
      await page.addInitScript(() => {
        ;(window as unknown as { __BRIDLE_TEST_WALLET__: unknown }).__BRIDLE_TEST_WALLET__ = {
          address: 'GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ',
          network: 'TESTNET',
          networkPassphrase: 'Test SDF Network ; September 2015',
        }
      })
      await page.route('**/policy', (route) => route.fulfill({ status: 404, json: {} }))
      await page.route('**/transactions/summary', (route) => route.fulfill({ status: 404, json: {} }))
      await page.route('**/transactions/stats*', (route) => route.fulfill({ json: { by_destination: [], over_time: [] } }))
      await page.route('**/transactions?*', (route) =>
        route.fulfill({ json: { items: malformed ? [null] : [], total: 0, limit: 20, offset: 0 } }),
      )

      await page.goto('/transactions')
      await page.getByRole('button', { name: 'Connect Freighter' }).click()

      await expect(page.getByRole('heading', { name: "This page couldn't be shown" })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible()
      await expect(page.locator('body')).not.toContainText(/TypeError|Cannot read|\.tsx/)

      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
      await page.screenshot({ path: testInfo.outputPath(`fallback-${colorScheme}.png`) })

      await page.getByRole('button', { name: 'Copy error ID' }).click()
      await expect(page.getByText('Error ID copied.')).toBeVisible()
      const copied = await page.evaluate(() => navigator.clipboard.readText())
      await expect(page.getByText(copied, { exact: true })).toBeVisible()
      expect(copied).toMatch(/^BR-[0-9A-F]{4}-[0-9A-F]{4}$/)

      malformed = false
      await page.getByRole('button', { name: 'Try again' }).click()
      await expect(page.getByRole('heading', { name: 'Transaction history' })).toBeVisible()
      await expect(page.getByText('No transactions match these filters.')).toBeVisible()
    })
  })
}
