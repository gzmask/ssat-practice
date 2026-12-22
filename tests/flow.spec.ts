import { test, expect, type Page } from '@playwright/test'
import { senses } from '../src/content'
import type { Data } from '../src/trainer'

async function open(page: Page) {
  await page.addInitScript(() => {
    let seed = 17
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  })
  await page.goto('/ssat-practice/')
  await expect(page.getByRole('heading', { name: 'Try 10 words' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}
function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}
function snapshot(page: Page): Promise<Data> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('wordtrail')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const get = db.transaction('practice').objectStore('practice').get('current')
          get.onsuccess = () => {
            resolve(get.result)
            db.close()
          }
          get.onerror = () => reject(get.error)
        }
      }),
  )
}
async function fits(page: Page) {
  const bad = await page.evaluate(() => {
    const issues: string[] = []
    if (document.body.scrollWidth > innerWidth) issues.push('page width')
    for (const btn of document.querySelectorAll('button,select,.guess,summary,.term')) {
      const b = btn.getBoundingClientRect()
      if (btn.matches('.term')) {
        if (b.width > btn.parentElement!.clientWidth) issues.push('term overflow')
      } else if (b.width < 44 || b.height < 44) issues.push('small target: ' + btn.textContent)
    }
    return issues
  })
  expect(bad).toEqual([])
}
test('ten cards → five questions → offline reload → due review → progress', async ({
  page,
  context,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.clock.install({ time: new Date(2026, 5, 30, 14, 0) })
  await open(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  for (let i = 0; i < 10; i++) {
    await expect(page.locator('.position')).toHaveText(i + 1 + ' of 10')
    if (i === 5) await page.setViewportSize({ width: 1024, height: 768 })
    await fits(page)
    await button(page, 'Reveal meaning').tap()
    await fits(page)
    await button(page, i === 0 ? 'Unsure' : i < 5 ? 'New' : 'Knew it').tap()
  }
  await expect(page.locator('.counts')).toContainText('5Knew it1Unsure4New')
  await button(page, 'Practice 5 words').tap()
  await fits(page)
  const term = await page.locator('.term').innerText()
  await button(page, 'I don’t know').tap()
  await expect(page.getByText('Skipped', { exact: true })).toBeVisible()
  await expect.poll(async () => (await snapshot(page)).attempts.length).toBe(1)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Skipped', { exact: true })).toBeVisible()
  await expect(page.locator('.term')).toHaveText(term)
  await expect
    .poll(async () =>
      page.evaluate(() =>
        [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      ),
    )
    .toBe(true)
  await button(page, 'Next question').tap()
  for (let i = 1; i < 5; i++) {
    const word = await page.locator('.term').innerText()
    const w = senses.find((w) => w.lemma === word.toLowerCase())!
    const answer = w.synonyms[0]
    await page.locator('.choices button').filter({ hasText: answer }).first().tap()
    await expect(page.getByText('Correct', { exact: true })).toBeVisible()
    if (i === 2) await page.getByLabel('I guessed').check()
    await button(page, i === 4 ? 'See results' : 'Next question').tap()
  }
  await expect(page.getByText('Words to revisit')).toBeVisible()
  await button(page, 'Back to practice').tap()
  await expect(page.getByText('Extra practice')).toBeVisible()
  await expect.poll(async () => (await snapshot(page)).round).toBe(null)
  await page.clock.fastForward(65000)
  await page.reload()
  await page.getByRole('button', { name: /Review due words/ }).tap()
  await expect(page.locator('.term')).toHaveText(term)
  const w = senses.find((w) => w.lemma === term.toLowerCase())!
  await page.locator('.choices button').filter({ hasText: w.synonyms[1] }).first().tap()
  await expect(page.getByText('Correct', { exact: true })).toBeVisible()
  await expect.poll(async () => (await snapshot(page)).attempts.length).toBe(6)
  const s = await snapshot(page)
  expect(s.attempts[0].rating).toEqual(1)
  expect(s.attempts[2].rating).toEqual(2)
  expect(s.attempts[5].variant).toEqual(1)
  expect(s.cards[w.id].reps).toEqual(2)
  await button(page, 'Progress').tap()
  await expect(page.getByText('4 / 5 (80%)')).toBeVisible()
  await expect(page.getByText('Next-day recall')).toBeVisible()
  expect(errors).toEqual([])
})
test('phone layout, keyboard, pause, drafts and confirmed restore', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [375, 667],
  ]) {
    await page.setViewportSize({ width, height })
    await fits(page)
  }
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
  )
  await expect(button(page, 'Reveal meaning')).toBeFocused()
  await page.keyboard.press('Enter')
  await fits(page)
  await button(page, 'Unsure').tap()
  const next = await page.locator('.term').innerText()
  await button(page, 'Pause session').tap()
  await button(page, 'Settings').tap()
  const draft = page.getByRole('textbox')
  await draft.fill('word one\nword two')
  await page.getByLabel(/Thinking time/).selectOption('10')
  await expect.poll(async () => (await snapshot(page)).settings.seconds).toBe(10)
  const downloading = page.waitForEvent('download')
  await button(page, 'Save backup').click()
  const path = await (await downloading).path()
  await draft.fill('changed')
  const file = page.locator('input[type=file]')
  await file.setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByRole('status')).toContainText('Invalid')
  const cancel = page.waitForEvent('dialog').then((dialog) => dialog.dismiss())
  await Promise.all([file.setInputFiles(path), cancel])
  await expect(draft).toHaveValue('changed')
  const confirm = page.waitForEvent('dialog').then((dialog) => dialog.accept())
  await Promise.all([file.setInputFiles(path), confirm])
  await expect(draft).toHaveValue('word one\nword two')
  await button(page, 'Practice').tap()
  await button(page, 'Resume quick check').tap()
  await expect(page.locator('.term')).toHaveText(next)
  await expect(page.locator('.position')).toHaveText('2 of 10')
})
test('active time excludes hidden and feedback intervals; retry is unscored', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 5, 30, 14, 0) })
  await open(page)
  await button(page, 'Pause session').tap()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: /Learn new words/ }).tap()
  const hide = (hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  await page.clock.fastForward(2000)
  await hide(true)
  await page.clock.fastForward(120000)
  await hide(false)
  await page.clock.fastForward(1000)
  await button(page, 'I don’t know').tap()
  await page.clock.fastForward(120000)
  for (let i = 1; i < 10; i++) {
    await button(page, 'Next question').tap()
    await button(page, 'I don’t know').tap()
  }
  await button(page, 'See results').tap()
  await expect.poll(async () => (await snapshot(page)).attempts.length).toBe(10)
  const s = await snapshot(page)
  expect(s.attempts[0].activeMs).toBeGreaterThanOrEqual(3000)
  expect(s.attempts[0].activeMs).toBeLessThan(8000)
  expect(s.attempts[1].activeMs).toBeLessThan(8000)
  await page.getByRole('button', { name: /Try these again/ }).tap()
  await button(page, 'I don’t know').tap()
  await expect.poll(async () => (await snapshot(page)).attempts.length).toBe(11)
  const retried = await snapshot(page)
  expect(retried.cards).toEqual(s.cards)
  expect(retried.attempts[10].variant).toBe(1)
  expect(retried.attempts[10].rating).toBeNull()
})
test('analogy feedback stays separate, ordered and resumable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  await button(page, 'Pause session').tap()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: /Practice analogies/ }).tap()
  const choices = page.locator('.choices button')
  await expect(choices).toHaveCount(5)
  const order = await choices.allTextContents()
  await fits(page)
  await expect.poll(async () => (await snapshot(page)).round?.mode).toBe('analogy')
  await page.reload()
  await expect(choices).toHaveText(order)
  await choices.first().tap()
  await expect(page.locator('.feedback')).toBeVisible()
  await expect.poll(async () => (await snapshot(page)).attempts.length).toBe(1)
  expect((await snapshot(page)).cards).toEqual({})
})

test('private verbal link, focus feedback, offline retry and separate progress', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const plan = '0'.repeat(30) + 'g' + '0'.repeat(28) + 's'
  await page.goto('/ssat-practice/#verbal=' + plan)
  await expect(page.getByRole('heading', { name: 'Verbal practice' })).toBeVisible()
  await expect.poll(async () => (await snapshot(page)).verbal?.plan).toBe(plan)
  await expect(page).not.toHaveURL(/#verbal=/)
  await fits(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await page.getByRole('button', { name: /Guessed/ }).tap()
  await page.getByRole('button', { name: /Start practice/ }).tap()
  await expect(page.locator('.position')).toHaveText('1 of 1')
  await expect(page.locator('.choices button')).toHaveCount(5)
  await fits(page)
  const first = await page.locator('.question h2').innerText()
  const row = (await snapshot(page)).verbal!.session!.rows[0]
  expect(row.n).toBe(31)
  await page.locator('.choices button').nth(row.order.indexOf(0)).tap()
  await page.getByLabel('I guessed').check()
  await expect.poll(async () => (await snapshot(page)).verbal?.session?.rows[0].guessed).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByLabel('I guessed')).toBeChecked()
  await button(page, 'See results').tap()
  await expect(page.getByText('Guessed', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Retry/ }).tap()
  await expect(page.locator('.question h2')).not.toHaveText(first)
  await button(page, 'Skip').tap()
  await button(page, 'See results').tap()
  await button(page, 'Progress').tap()
  await expect(page.getByText('Verbal practice')).toBeVisible()
  expect((await snapshot(page)).attempts).toEqual([])
})
test('a standalone browser can import a study link without replacing word practice', async ({
  page,
}) => {
  await open(page)
  await button(page, 'Verbal').tap()
  await page.getByText('Use a study link').click()
  const input = page.getByLabel('Paste study link')
  const plan = 's' + '0'.repeat(59)
  await input.fill('https://example.com/#verbal=bad')
  await expect(button(page, 'Load plan')).toBeDisabled()
  await input.fill('https://example.com/#verbal=' + plan)
  await button(page, 'Load plan').click()
  await expect(page.getByText('Your paper review')).toBeVisible()
  await page.getByText(/Study notes/).click()
  await page.getByText(/#1 · nuisance/).click()
  await button(page, 'Practice this skill').click()
  await expect(page.locator('.position')).toHaveText('1 of 1')
  await expect.poll(async () => (await snapshot(page)).verbal?.plan).toBe(plan)
  expect((await snapshot(page)).round?.mode).toBe('check')
})
test('full verbal section, clock runs away from tab and auto-submits blanks', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 4, 1, 12) })
  await open(page)
  await button(page, 'Verbal').tap()
  await page.getByRole('button', { name: /Start full section/ }).tap()
  await expect(page.locator('.position')).toHaveText('1 of 60')
  await page.locator('.choices button').first().tap()
  await expect(page.locator('.feedback')).toHaveCount(0)
  await page.getByLabel('I guessed').check()
  await button(page, 'Next').tap()
  await button(page, 'Back').tap()
  await expect(page.getByLabel('I guessed')).toBeChecked()
  await button(page, 'Practice').tap()
  await page.clock.fastForward(31 * 60 * 1000)
  await button(page, 'Verbal').tap()
  await expect(page.getByText('59 skipped', { exact: true })).toBeVisible()
  await expect.poll(async () => (await snapshot(page)).verbal?.past.length).toBe(60)
  expect((await snapshot(page)).round?.mode).toBe('check')
})
