import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 60000,
  workers: 2,
  use: { baseURL: 'http://localhost:4174', hasTouch: true, viewport: { width: 768, height: 1024 } },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4174 --strictPort --bypass-lock',
    url: 'http://localhost:4174',
    reuseExistingServer: false,
  },
})
