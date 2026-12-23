import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Build the cache list from the actual output, including local fonts, art and vocabulary.
const certDir = process.env.WORDTRAIL_CERT_DIR
export default defineConfig(({ mode }) => {
  // Base supports GitHub Pages subpaths; see .env.production.
  const base = loadEnv(mode, process.cwd(), '').VITE_BASE || '/'
  return {
    base,
    preview: {
      https: certDir
        ? {
            cert: readFileSync(join(certDir, 'cert.pem')),
            key: readFileSync(join(certDir, 'key.pem')),
          }
        : undefined,
    },
    plugins: [
      react(),
      {
        name: 'offline-assets',
        apply: 'build',
        writeBundle({ dir }) {
          const root = dir ?? 'dist'
          // The manifest comes from public/ untouched by Vite; rebase it so PWA install works under the base.
          const manifestPath = join(root, 'manifest.webmanifest')
          const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
          manifest.start_url = base
          manifest.scope = base
          manifest.icons = manifest.icons.map((icon: { src: string }) => ({
            ...icon,
            src: base + icon.src.replace(/^\//, ''),
          }))
          writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
          const urls = readdirSync(root, { recursive: true, encoding: 'utf8' })
            // The rescue path must never depend on the installed app or its cache.
            .filter((p) => p !== 'sw.js' && !p.startsWith('upgrade/') && p.includes('.'))
            .sort()
          const hash = createHash('sha256')
          const worker = readFileSync('src/worker.js', 'utf8')
          hash.update(worker)
          for (const file of urls) hash.update(file).update(readFileSync(join(root, file)))
          const version = hash.digest('hex').slice(0, 16)
          const shell = readFileSync(join(root, 'index.html'), 'utf8')
          writeFileSync(join(root, 'upgrade', 'release.json'), JSON.stringify({ version }))
          writeFileSync(
            join(root, 'sw.js'),
            worker
              .replace('__VERSION__', version)
              .replace('__BASE__', base)
              .replace("'__FILES__'", JSON.stringify(urls.map((p) => base + p)))
              .replace("'__SHELL__'", () => JSON.stringify(shell)),
          )
        },
      },
    ],
  }
})
