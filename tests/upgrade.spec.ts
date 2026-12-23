import { expect, test } from '@playwright/test'
import { createServer } from 'node:http'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { snapshot } from './snapshot'

const base = '/ssat-practice/'
// Serve a previous cache-first worker on the same scope. Browser request routing
// cannot reliably intercept service-worker installations, especially on WebKit.
const legacy = `
  self.oninstall=e=>e.waitUntil(caches.open('wordtrail-0000000000000000').then(c=>c.add('index.html')))
  self.onactivate=e=>e.waitUntil(self.clients.claim())
  self.onfetch=e=>{
    if(new URL(e.request.url).pathname==='${base}')e.respondWith(caches.match('index.html'))
  }
`

async function withOrigin(
  baseURL: string | undefined,
  run: (url: string, faults: { legacy: boolean; fail: string }) => Promise<void>,
) {
  const faults = { legacy: false, fail: '' }
  const server = createServer(async (req, res) => {
    const path = req.url!
    if (!path.startsWith(base)) {
      res.writeHead(404).end()
      return
    }
    if (faults.fail && path.startsWith(base + faults.fail)) {
      res.writeHead(503).end()
      return
    }
    if (faults.legacy && path === base + 'sw.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' }).end(legacy)
      return
    }
    if (faults.legacy && path === base + 'index.html') {
      res
        .writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'max-age=600' })
        .end('<h1>Old app</h1>')
      return
    }
    const response = await fetch(new URL(path, baseURL))
    res.writeHead(response.status, {
      'Content-Type': response.headers.get('content-type') ?? 'application/octet-stream',
      'Cache-Control': 'max-age=600',
    })
    res.end(Buffer.from(await response.arrayBuffer()))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    await run('http://127.0.0.1:' + (server.address() as AddressInfo).port + base, faults)
  } finally {
    server.close()
    server.closeAllConnections()
  }
}

test('upgrade escapes a stale worker and warm HTTP cache with another tab open', async ({
  page,
  context,
  baseURL,
}) => {
  await withOrigin(baseURL, async (url, faults) => {
    faults.legacy = true
    await page.goto(url + '#verbal=m' + '0'.repeat(59))
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByLabel('Draft word list').fill('saved before upgrade')
    await expect.poll(async () => (await snapshot(page)).draft).toBe('saved before upgrade')
    const data = await snapshot(page)
    await page.evaluate(async () => {
      await caches.open('wordtrail-unrelated')
      localStorage.setItem('other', 'keep')
    })
    await page.reload()
    await expect(page.getByText('Old app')).toBeVisible()
    faults.legacy = false
    const upgrade = await context.newPage()
    await upgrade.goto(url + 'upgrade/#math')
    await expect(upgrade).toHaveURL(url + '#math', { timeout: 12000 })
    await expect(upgrade.getByRole('heading', { name: 'Math Coach' })).toBeVisible()
    await expect(page.getByText('Old app')).toBeVisible()
    expect(await snapshot(upgrade)).toEqual(data)
    expect(await upgrade.evaluate(() => localStorage.getItem('other'))).toBe('keep')
    const names = await upgrade.evaluate(() => caches.keys())
    expect(names).toContain('wordtrail-unrelated')
    expect(names).not.toContain('wordtrail-0000000000000000')
    await upgrade.reload()
    await expect(upgrade.getByRole('button', { name: 'Math', exact: true })).toBeVisible()
    await context.setOffline(true)
    await upgrade.reload()
    await expect(upgrade.getByRole('heading', { name: 'Math Coach' })).toBeVisible()
    expect(await snapshot(upgrade)).toEqual(data)
  })
})

test('same-release repair restores a damaged shell and offline assets without resetting a round', async ({
  page,
  context,
}) => {
  await page.goto(base + '#math')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.getByRole('button', { name: /Start transfer check/ }).click()
  await page.locator('.choices button').first().click()
  await expect
    .poll(async () => (await snapshot(page)).math?.session?.rows[0].choice)
    .toEqual(expect.any(Number))
  const before = (await snapshot(page)).math!.session!
  await page.evaluate(async (base) => {
    const cache = await caches.open((await caches.keys()).find((k) => k.startsWith('wordtrail-'))!)
    await cache.put(base + 'index.html', new Response('Broken'))
    const chunk = (await cache.keys()).find(
      (k) => k.url.includes('MathPage-') && k.url.endsWith('.js'),
    )!
    await cache.delete(chunk)
    await cache.put(base + 'upgrade/index.html', new Response('Stale upgrade page'))
  }, base)
  await page.goto(base + 'upgrade/#math')
  await expect(page).toHaveURL(new RegExp(base + '#math$'), { timeout: 12000 })
  await expect(page.locator('.position')).toHaveText('1 of 6')
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.choices [aria-pressed=true]')).toHaveCount(1)
  const after = (await snapshot(page)).math!.session!
  expect(after.started).toBe(before.started)
  expect(after.rows[0].choice).toBe(before.rows[0].choice)
})

test('direct phone link handles a missing slash and can be used on a fresh profile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto(base + 'upgrade#math')
  await expect(page).toHaveURL(new RegExp(base + '#math$'), { timeout: 12000 })
  await expect(page.getByRole('heading', { name: 'Math Coach' })).toBeVisible()
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
})

test('failed release check and asset download preserve offline practice and allow retry', async ({
  page,
  context,
  baseURL,
}) => {
  await withOrigin(baseURL, async (url, faults) => {
    await page.goto(url)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByLabel('Draft word list').fill('keep this draft')
    await expect.poll(async () => (await snapshot(page)).draft).toBe('keep this draft')
    const prev = await snapshot(page)
    faults.fail = 'upgrade/release.json'
    await page.getByRole('link', { name: 'Update Wordtrail' }).click()
    const retry = page.getByRole('button', { name: 'Try again' })
    await expect(retry).toBeVisible()
    faults.fail = 'fox.svg'
    await retry.click()
    await expect(retry).toBeVisible()
    expect(await snapshot(page)).toEqual(prev)
    await context.setOffline(true)
    const offline = await context.newPage()
    await offline.goto(url)
    await expect(offline.getByRole('button', { name: 'Math', exact: true })).toBeVisible()
    await offline.close()
    await context.setOffline(false)
    faults.fail = ''
    await retry.click()
    await expect(page).toHaveURL(url, { timeout: 12000 })
    await expect(page.getByRole('button', { name: 'Math', exact: true })).toBeVisible()
    expect(await snapshot(page)).toEqual(prev)
  })
})
