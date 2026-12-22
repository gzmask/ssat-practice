/* global self, caches, URL, fetch */
const name = 'wordtrail-__VERSION__'
const base = '__BASE__'
const files = '__FILES__'
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(name).then((cache) => cache.addAll(files)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k.startsWith('wordtrail-') && k !== name).map((k) => caches.delete(k)),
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
      ? base + 'index.html'
      : files.includes(url.pathname)
        ? url.pathname
        : null
  if (!key) return
  event.respondWith(
    caches.open(name).then(async (cache) => (await cache.match(key)) ?? fetch(event.request)),
  )
})
