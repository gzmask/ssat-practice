/* global document, location, navigator, URL, fetch, MessageChannel, setTimeout, clearTimeout */
// Independent of the React bundle, which may still be served by a previous worker.
const base = new URL('../', location.href)
const notice = document.querySelector('[role=status]')
const expires = Date.now() + 60000
function pause() {
  if (Date.now() >= expires) throw new Error('Update timed out.')
  return new Promise((resolve) => setTimeout(resolve, 100))
}

async function upgrade() {
  if (!navigator.serviceWorker)
    throw new Error('Open this page in a browser with HTTPS and offline storage enabled.')
  const url = new URL('upgrade/release.json', base)
  url.searchParams.set('check', Date.now())
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('The release is not available yet.')
  const { version } = await response.json()
  if (!/^[0-9a-f]{16}$/.test(version)) throw new Error('Could not verify the release.')

  notice.textContent = 'Downloading the latest practice files…'
  const reg = await navigator.serviceWorker.register(new URL('sw.js', base), {
    scope: base.href,
    updateViaCache: 'none',
  })
  if (!reg.installing) await reg.update()
  const worker = reg.installing || reg.waiting || reg.active
  if (!worker) throw new Error('Could not find the Wordtrail offline worker.')
  while (worker.state === 'installing') await pause()
  if (worker.state === 'redundant') throw new Error('The download was interrupted.')

  // An already-active worker may have a stale or damaged cache even when sw.js is unchanged.
  const reply = new MessageChannel()
  const checked = new Promise((resolve) => {
    reply.port1.onmessage = (event) => resolve(event.data)
  })
  worker.postMessage({ type: 'WORDTRAIL_UPGRADE', version, repair: worker.state === 'activated' }, [
    reply.port2,
  ])
  const confirmed = await checked
  reply.port1.close()
  if (confirmed !== version)
    throw new Error('The download did not match the release. Please retry.')
  notice.textContent = 'Opening the updated app…'
  while (
    reg.active !== worker ||
    worker.state !== 'activated' ||
    navigator.serviceWorker.controller !== worker
  ) {
    if (worker.state === 'redundant') throw new Error('A newer release is available. Please retry.')
    await pause()
  }
}

let timer
const timeout = new Promise((_, reject) => {
  timer = setTimeout(
    () => reject(new Error('The update timed out. Check your connection and try again.')),
    60000,
  )
})
Promise.race([upgrade(), timeout])
  .then(() => {
    if (['#math', '#verbal'].includes(location.hash)) base.hash = location.hash
    location.replace(base.href)
  })
  .catch(() => {
    document.querySelector('h1').textContent = 'Update not completed'
    notice.textContent =
      'Connect to the internet and retry. If Wordtrail was just released, allow a few minutes for the files to arrive.'
    document.querySelector('div').hidden = false
    document.querySelector('button').onclick = () => location.reload()
  })
  .finally(() => clearTimeout(timer))
