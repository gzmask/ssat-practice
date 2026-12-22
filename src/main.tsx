import { createRoot } from 'react-dom/client'
import App from './App'
import { begin } from './trainer'
import { load, save } from './store'
import './styles.css'

async function open() {
  const s = await load()
  const ready = s.revision ? s : await save(s, begin(s, 'check'))
  createRoot(document.getElementById('root')!).render(<App initial={ready} />)
}
void open().catch(() => {
  document.getElementById('root')!.textContent =
    'Unable to open your practice. Enable browser storage and reload this page.'
})
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker
    .register(import.meta.env.BASE_URL + 'sw.js')
    .catch(() => console.warn('Offline caching is unavailable.'))
