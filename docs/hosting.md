# Hosting (AWS Amplify)

Two Amplify apps, us-east-1:

| App | Amplify app id | Serves |
|---|---|---|
| `loomlance-splah` (this repo) | `dm6jgdrn2jndi` | www.loomlance.com (apex redirects to www) |
| `loomlance-dashboard` | `d26csm1u8ev2jz` | app.loomlance.com |

## What gets published

`amplify.yml` in this repo **overrides the console build settings**. Its build step runs
`node scripts/assemble-site.mjs`, which copies only the allowlisted public files
(`scripts/site-files.mjs`) into `dist/`, and Amplify publishes `dist/` only.

- Preview locally: `npm run build:site` prints every file that will go live.
- A new kind of public file (e.g. a `.mp4`, or a file outside `assets/`) must be added to the
  allowlist, or it won't ship. `npm test` fails if a page links to a local file that isn't published.
- If the build fails, Amplify keeps serving the previous deployment.

Until 2026-12-10 the console published the repo root, so `docs/`, the audits, specs, `package.json`
and `scripts/` were publicly readable.

## Redirects and rewrites (console only)

Amplify console → app → Hosting → **Rewrites and redirects** → Manage redirects. These can't live in
the repo. The editor takes **JSON**, so every backslash in a source must be doubled (`\\.`, not `\.`),
or it fails with "bad escaped character".

### loomlance-splah (marketing site)

```json
[
  { "source": "https://loomlance.com", "target": "https://www.loomlance.com", "status": "301" },
  { "source": "/<*>", "target": "/404.html", "status": "404-200" }
]
```

Set 2026-12-10. Before that, rule 1 was a 302 (temporary), and rule 2 sent missing pages to
`/index.html`, so a typo'd URL showed the homepage. Rule 2 needs a deploy that contains `404.html`.
Amplify first 301s `/nope` to `/nope/`, then answers 404 with the 404 page.

Check:
```bash
curl -sI https://loomlance.com/pricing | head -3                    # 301 -> https://www.loomlance.com/pricing
curl -sL -o /dev/null -w "%{http_code}\n" https://www.loomlance.com/nope  # 404, body = the 404 page
curl -s -o /dev/null -w "%{http_code}\n" https://www.loomlance.com/pricing # 200
```

### loomlance-dashboard (app, single-page app)

The whole app is one `index.html`; JavaScript draws each route. Every address without a file
extension (or with one that isn't a real asset type) gets `index.html` with **200**; real files
(`.js`, `.css`, images, fonts…) are served as-is, so a missing one still 404s. This replaces the old
`/<*>` → `/index.html` (404-200) rule:

```json
[
  {
    "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|json|map|png|svg|txt|webp|woff|woff2|ttf|pdf|xml)$)([^.]+$)/>",
    "target": "/index.html",
    "status": "200"
  }
]
```

Set 2026-12-10. Before that, app routes such as `/login`, `/invoices` and the client invoice links
`/i/<token>` came back with HTTP **404** (after a trailing-slash 301) while still rendering the app,
which breaks uptime monitors, link checkers, and email link scanners/previews.

Check: `curl -sL -o /dev/null -w "%{http_code}\n" https://app.loomlance.com/login` → 200.

## Response headers

`customHttp.yml` (repo root) sets the security headers for every path. Amplify reads it from the
repo, independent of `amplify.yml`. CSP is not set yet: see `docs/security-hardening-checklist.md`.
