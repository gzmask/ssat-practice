import { expect, test } from '@playwright/test'
import { snapshot } from './snapshot'

test('cold check: private baseline, flags, navigation, offline deadline and separate progress', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.clock.install({ time: new Date(2026, 7, 2, 12) })
  await page.goto('/ssat-practice/#math=' + 'c'.repeat(49) + 'u.' + '-'.repeat(49) + 'c.60')
  await expect(page).toHaveURL(/#math$/)
  await expect(page.getByRole('heading', { name: 'Paper baseline' })).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await page.getByRole('button', { name: /Start transfer check/ }).tap()
  await expect(page.locator('.position')).toHaveText('1 of 6')
  await expect(page.getByText('Hint', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Skip & return' }).tap()
  await page.locator('.choices button').first().tap()
  await page.getByLabel('I guessed').check()
  await expect(page.locator('.feedback')).toHaveCount(0)
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
  await expect.poll(async () => (await snapshot(page)).math?.session?.rows[1].guessed).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByLabel('I guessed')).toBeChecked()
  await page.getByRole('button', { name: 'Progress', exact: true }).tap()
  await page.clock.fastForward(433000)
  await page.getByRole('button', { name: 'Math', exact: true }).tap()
  await expect(page.getByRole('heading', { name: 'Pacing report' })).toBeVisible()
  await expect(page.getByText('4 unreached', { exact: true })).toBeVisible()
  await expect(page.getByText('1 skipped', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Progress', exact: true }).tap()
  await expect(page.getByText('Math Coach', { exact: true })).toBeVisible()
})
test('vocabulary survives math hints and practice, results, skill review and resume', async ({
  page,
}) => {
  await page.goto('/ssat-practice/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Math').tap()
  await button('Start daily practice').tap()
  await button('Hint 1').tap()
  await button('Hint 2').tap()
  await page.locator('.choices button').first().tap()
  await expect(page.locator('.feedback')).toBeVisible()
  await button('End practice').tap()
  await expect(page.getByText('1 assisted', { exact: true })).toBeVisible()
  await button('Math home').tap()
  await button('Practice').tap()
  await button('Resume quick check').tap()
  await expect(page.locator('.position')).toHaveText('1 of 10')
})

test('offline skill lesson, typeset equation and interactive triangle review', async ({
  page,
  context,
}) => {
  await page.goto('/ssat-practice/#math')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.getByLabel('Choose a math skill').selectOption('fractionEquation')
  await button('Practice this skill').tap()
  await expect(page.locator('.katex')).toBeVisible()
  await button('End practice').tap()
  await page.getByLabel('Choose a math skill').selectOption('triangles')
  await button('Practice this skill').tap()
  await expect(page.getByRole('slider')).toHaveCount(0)
  await button('Skip').tap()
  const highlight = page.locator('.m-fan polygon')
  const before = await highlight.getAttribute('points')
  await page.getByRole('slider').press('End')
  await expect(highlight).not.toHaveAttribute('points', before!)
  await button('Try a variation').tap()
  await expect(page.getByRole('slider')).toHaveCount(0)
})

test('count three items by building distinct orders before practice', async ({ page }) => {
  await page.goto('/ssat-practice/#math')
  await page.getByLabel('Choose a math skill').selectOption('arrange')
  for (const order of ['ABC', 'ABC', 'BAC', 'BCA', 'CAB', 'CBA', 'ACB']) {
    for (const id of order) await page.getByRole('button', { name: 'Place ' + id }).tap()
  }
  await expect(page.getByText('6 of 6 orders found')).toBeVisible()
  await page.getByRole('button', { name: 'Practice this skill' }).tap()
  await expect(page.getByRole('button', { name: 'Place A' })).toHaveCount(0)
})

test('timed six: return, submit once and retry on a new form', async ({ page }) => {
  await page.goto('/ssat-practice/#math')
  await page.getByRole('button', { name: /Start transfer check/ }).tap()
  for (let i = 0; i < 6; i++) {
    if (i === 0) await page.getByRole('button', { name: 'Skip & return' }).tap()
    else {
      await page.locator('.choices button').first().tap()
      await page.getByRole('button', { name: i === 5 ? 'Return to #1' : 'Next', exact: true }).tap()
    }
  }
  await page.locator('.choices button').first().tap()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Submit round' }).tap()
  await expect(page.getByText(/1 answered on return/)).toBeVisible()
  await expect.poll(async () => (await snapshot(page)).math?.history.length).toBe(1)
  const first = (await snapshot(page)).math!.history[0].rows
  await page.locator('.m-breakdown summary').first().click()
  await page.getByRole('button', { name: 'Practice this skill' }).tap()
  await expect
    .poll(async () => (await snapshot(page)).math?.session?.rows[0].form)
    .toBe(first[0].form + 1)
})
