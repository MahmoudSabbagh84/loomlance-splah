// Which repo files are published to loomlance.com.
//
// Amplify deploys only `dist/` (see amplify.yml), which assembleSite() fills from this allowlist.
// Everything else in the repo (docs, audits, specs, build scripts, configs, keys) stays private.
// Before 2026-12-10 Amplify published the repo root, so internal notes were publicly readable.
// A new kind of public file (e.g. a video) must be added here, or it won't ship.
import fs from 'node:fs'
import path from 'node:path'

const PUBLIC = [
  /^[^/]+\.html$/, // top-level pages
  /^blog\/[^/]+\.(html|xml)$/, // generated posts + feed
  /^assets\/.+\.(png|jpe?g|webp|avif|gif|svg|mp4|webm)$/, // page images and screen recordings
  /^(app\.css|auth-loomlance\.js)$/,
  /^(logo|logo-\d+|logo-trimmed|og-image)\.png$/,
  /^(robots\.txt|sitemap\.xml|llms\.txt)$/,
  /^\.well-known\/security\.txt$/,
  /^fonts\/[^/]+\.woff2$/, /^fonts\/OFL\.txt$/, // self-hosted web fonts + their licence
]

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist'])

export function isPublic(relPath) {
  const p = relPath.replace(/\\/g, '/')
  return PUBLIC.some((rule) => rule.test(p))
}

function walk(root, dir = '') {
  const out = []
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) out.push(...walk(root, rel))
    } else if (entry.isFile()) {
      out.push(rel)
    }
  }
  return out
}

// Copies every public file from `root` into `outDir`; returns the copied paths (posix, relative).
export function assembleSite(root, outDir) {
  const shipped = walk(root).filter(isPublic)
  for (const rel of shipped) {
    const dest = path.join(outDir, rel)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(path.join(root, rel), dest)
  }
  return shipped
}
