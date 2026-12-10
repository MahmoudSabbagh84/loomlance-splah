// Build step for Amplify (amplify.yml): copy only the public site files into dist/.
// Run locally with `npm run build:site` to see exactly what will be published.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { assembleSite } from './site-files.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

fs.rmSync(dist, { recursive: true, force: true })
const shipped = assembleSite(root, dist)
if (!shipped.includes('index.html')) {
  console.error('assemble-site: index.html is missing, refusing to publish an empty site')
  process.exit(1)
}
console.log(`assemble-site: ${shipped.length} public files -> dist/`)
for (const f of shipped) console.log(`  ${f}`)
