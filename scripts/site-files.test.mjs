import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isPublic, assembleSite } from './site-files.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('publishes pages, the blog, styles, the scripts pages load, images and crawler files', () => {
  for (const p of [
    'index.html', 'pricing.html', '404.html', 'blog/feed.xml', 'blog/some-post.html',
    'app.css', 'auth-loomlance.js', 'logo.png', 'logo-1024.png', 'logo-trimmed.png', 'og-image.png',
    'robots.txt', 'sitemap.xml', 'llms.txt', '.well-known/security.txt', 'assets/screens/invoice.png',
    'fonts/archivo-latin.woff2', 'fonts/archivo-latin-ext.woff2', 'fonts/OFL.txt',
  ]) assert.ok(isPublic(p), `${p} should be published`)
})

test('keeps internal files private', () => {
  for (const p of [
    'docs/qa-findings.md', 'docs/security-hardening-checklist.md', 'docs/superpowers/specs/x.md', 'docs/page.html',
    'SEO-AUDIT.md', 'AAA-pass-report.md', 'LoomLance-Design-System.md', 'README.md',
    'package.json', 'package-lock.json', 'scripts/build-blog.mjs', 'scripts/site-files.mjs',
    'tailwind.config.js', 'postcss.config.js', 'src/tokens.css', 'customHttp.yml', 'amplify.yml', '.gitignore',
    'app.pk8.pem', 'loomlance.2026-06-29.private-key.pem', '.impeccable/critique/x.md',
    '.github/workflows/blog.yml', 'node_modules/x/index.js', 'dist/index.html',
    'fonts/source/archivo.ttf', 'fonts/notes.md',
  ]) assert.ok(!isPublic(p), `${p} must stay private`)
})

test('treats Windows path separators the same way', () => {
  assert.ok(isPublic('blog\\post.html'))
  assert.ok(!isPublic('docs\\qa-findings.md'))
})

test('the assembled site has every page and every local file the pages reference, and nothing private', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'loomlance-site-'))
  try {
    const shipped = assembleSite(ROOT, out)
    for (const f of shipped) assert.ok(isPublic(f), `${f} was shipped but is not public`)
    for (const f of fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
      assert.ok(shipped.includes(f), `page ${f} was not shipped`)
    }
    const exists = (rel) => [rel, `${rel}.html`, `${rel.replace(/\/$/, '')}.html`, rel === '' ? 'index.html' : null]
      .some((c) => c !== null && fs.existsSync(path.join(out, c)) && fs.statSync(path.join(out, c)).isFile())
    const local = /(?:src|href)="(?!https?:|\/\/|mailto:|tel:|#|data:)([^"?#]*)/g
    const self = /(?:src|href|content)="https:\/\/(?:www\.)?loomlance\.com\/([^"?#]*)/g
    for (const page of shipped.filter((f) => f.endsWith('.html'))) {
      const html = fs.readFileSync(path.join(out, page), 'utf8')
      for (const [, ref] of html.matchAll(local)) {
        const rel = ref.startsWith('/') ? ref.slice(1) : path.posix.join(path.posix.dirname(page), ref)
        assert.ok(exists(rel.replace(/^\.\//, '')), `${page} links to ${ref}, which is not shipped`)
      }
      for (const [, rel] of html.matchAll(self)) {
        assert.ok(exists(rel), `${page} links to https://…/${rel}, which is not shipped`)
      }
    }
    // Stylesheets pull fonts (and anything else) by url(): those files must ship too.
    for (const css of shipped.filter((f) => f.endsWith('.css'))) {
      const text = fs.readFileSync(path.join(out, css), 'utf8')
      for (const [, ref] of text.matchAll(/url\(\s*['"]?(?!data:|https?:|\/\/)([^'")?#]+)/g)) {
        const rel = ref.startsWith('/') ? ref.slice(1) : path.posix.join(path.posix.dirname(css), ref)
        assert.ok(exists(rel), `${css} uses url(${ref}), which is not shipped`)
      }
    }
  } finally {
    fs.rmSync(out, { recursive: true, force: true })
  }
})
