/* global self, caches, URL, fetch, Request, Response */
const version = '__VERSION__'
const name = 'wordtrail-' + version
const base = '__BASE__'
const files = '__FILES__'
// Pin the HTML to this exact build. A fresh HTTP cache entry for index.html
// can point at the previous release even when sw.js is already up to date.
const shell = '__SHELL__'
const index = base + 'index.html'
async function refresh() {
  const cache = await caches.open(name)
  const assets = files.filter((path) => path !== index)
  await cache.addAll(assets.map((path) => new Request(path, { cache: 'reload' })))
  await cache.put(
    index,
    new Response(shell, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
  )
}
self.addEventListener('install', (event) => {
  event.waitUntil(refresh())
})
// Ordinary installs still wait. Only a deliberate visit to /upgrade/ activates
// the downloaded release while other tabs are open; never reload those tabs.
self.addEventListener('message', (event) => {
  const port = event.ports[0]
  if (event.data?.type !== 'WORDTRAIL_UPGRADE' || !port) return
  event.waitUntil(
    (async () => {
      if (event.data.version !== version) return port.postMessage(null)
      try {
        if (event.data.repair) await refresh()
        await self.skipWaiting()
        port.postMessage(version)
      } catch {
        port.postMessage(null)
      }
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => /^wordtrail-[a-f0-9]{16}$/.test(k) && k !== name)
          .map(async (k) => {
            if (await caches.match(index, { cacheName: k })) await caches.delete(k)
          }),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  // Keys include the deploy base, e.g. /ssat-practice/assets/app.js.
  const key =
    url.pathname === base || url.pathname === base.replace(/\/$/, '')
      ? index
      : files.includes(url.pathname)
        ? url.pathname
        : null
  if (!key) return
  event.respondWith(
    caches.open(name).then(async (cache) => (await cache.match(key)) ?? fetch(event.request)),
  )
})
