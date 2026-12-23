import type { Page } from '@playwright/test'
import type { Data } from '../src/trainer'

export function snapshot(page: Page): Promise<Data> {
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
