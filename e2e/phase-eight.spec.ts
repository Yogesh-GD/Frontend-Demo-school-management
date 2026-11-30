import { expect, test } from '@playwright/test'

async function enterDemo(page: import('@playwright/test').Page, accountName: string) {
  await page.goto('/login')
  await page.getByRole('button', { name: new RegExp(accountName) }).click()
  await page.getByRole('button', { name: 'Enter demo workspace' }).click()
  await expect(page).toHaveURL(/\/app$/)
}

test('principal can open school-scoped reports and switch report views', async ({ page }) => {
  await enterDemo(page, 'Principal Alex Morgan')
  await page.getByRole('link', { name: 'Reports' }).click()
  await expect(page.getByRole('heading', { name: 'School insights' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Student 360 history' })).toBeVisible()
  await page.getByRole('tab', { name: 'Teacher activity' }).click()
  await expect(page.getByRole('heading', { name: 'Teacher activity timeline' })).toBeVisible()
  await page.getByRole('tab', { name: 'Fee collection' }).click()
  await expect(page.getByRole('heading', { name: 'Fee collection report' })).toBeVisible()
})

test('platform administrator can change a tenant plan and branding', async ({ page }) => {
  await enterDemo(page, 'Platform Admin Avery Bennett')
  await page.getByRole('link', { name: 'Platform' }).click()
  await expect(page.getByRole('heading', { name: 'Tenant management' })).toBeVisible()
  await page.getByRole('button', { name: 'Manage' }).first().click()
  await page.getByLabel('Demo plan').selectOption('Enterprise')
  await page.getByRole('button', { name: 'Save tenant settings' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('cell', { name: 'Enterprise' })).toBeVisible()
})

test('parent portal is linked-child scoped and mobile layout has no horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await enterDemo(page, 'Parent Sofia Park')
  await page.getByRole('link', { name: 'My', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Mia Park' })).toBeVisible()
  await expect(page.getByLabel('Select linked child').locator('option')).toHaveCount(1)
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }))
  expect(widths.content).toBeLessThanOrEqual(widths.viewport + 1)
})

test('parent can complete a clearly simulated fee payment and see a receipt', async ({ page }) => {
  await enterDemo(page, 'Parent Sofia Park')
  await page.getByRole('link', { name: 'Fees', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Fee summary' })).toBeVisible()
  await page.getByRole('button', { name: 'Simulate payment' }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/Method: Simulated cash/)).toBeVisible()
  page.once('dialog', (confirm) => confirm.accept())
  await dialog.getByRole('button', { name: 'Simulate payment' }).click()
  await expect(page.getByText('Paid', { exact: true })).toBeVisible()
  await page.getByText('Receipt history').click()
  await expect(page.getByText(/DEMO-/).first()).toBeVisible()
})
