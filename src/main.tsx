import { createRoot } from 'react-dom/client'
import App from './App'
import { begin } from './trainer'
import { readPlan } from './verbal'
import { readMathPlan } from './math'
import { load, save } from './store'
import './styles.css'

async function open() {
  const s = await load()
  const plan = readPlan(location.hash)
  const paper = readMathPlan(location.hash)
  let ready = s
  if (paper) {
    ready = await save(s, { ...s, math: { history: [], ...s.math, paper } })
    history.replaceState(null, '', '#math')
  } else if (plan) {
    if (plan !== s.verbal?.plan)
      ready = await save(s, { ...s, verbal: { ...s.verbal, past: s.verbal?.past ?? [], plan } })
    history.replaceState(null, '', '#verbal')
  } else if (!s.revision) ready = await save(s, begin(s, 'check'))
  createRoot(document.getElementById('root')!).render(<App initial={ready} />)
}
// Static hosts redirect directory URLs, but a SPA fallback can serve the app instead.
if (location.pathname === import.meta.env.BASE_URL + 'upgrade') {
  location.replace(import.meta.env.BASE_URL + 'upgrade/' + location.hash)
} else {
  void open().catch(() => {
    document.getElementById('root')!.textContent =
      'Unable to open your practice. Enable browser storage and reload this page.'
  })
  if (import.meta.env.PROD && 'serviceWorker' in navigator)
    void navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'sw.js', { updateViaCache: 'none' })
      .catch(() => console.warn('Offline caching is unavailable.'))
}
