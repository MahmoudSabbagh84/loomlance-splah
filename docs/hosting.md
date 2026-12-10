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

Amplify console → app → Hosting → **Rewrites and redirects**. These can't live in the repo.

### loomlance-splah (marketing site)

| Order | Source | Target | Type |
|---|---|---|---|
| 1 | `https://loomlance.com` | `https://www.loomlance.com` | **301** (permanent) |
| 2 | `/<*>` | `/404.html` | **404 (Rewrite)** |

As of 2026-12-10 rule 1 was a 302 (temporary), and rule 2 sent missing pages to `/index.html`
(404-200), so a typo'd URL showed the homepage. Change rule 2 only **after** a deploy that contains
`404.html`.

Check:
```bash
curl -sI https://loomlance.com/pricing | head -3                    # 301 -> https://www.loomlance.com/pricing
curl -s -o /dev/null -w "%{http_code}\n" https://www.loomlance.com/nope   # 404, body = the 404 page
curl -s -o /dev/null -w "%{http_code}\n" https://www.loomlance.com/pricing # 200
```

### loomlance-dashboard (app, single-page app)

Replace the `/<*>` → `/index.html` (404-200) rule with Amplify's documented SPA rewrite:

| Source | Target | Type |
|---|---|---|
| `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|jpeg\|js\|json\|map\|png\|svg\|txt\|webp\|woff\|woff2\|ttf\|pdf\|xml)$)([^.]+$)/>` | `/index.html` | **200 (Rewrite)** |

(Enter the source without the backslashes before `|`; they are only escaping the table.)

As of 2026-12-10 app routes such as `/login` and `/forgot-password` came back with HTTP **404** while
still rendering the app, which breaks uptime monitors and link checkers.

Check: `curl -s -o /dev/null -w "%{http_code}\n" https://app.loomlance.com/login` → 200.

## Response headers

`customHttp.yml` (repo root) sets the security headers for every path. Amplify reads it from the
repo, independent of `amplify.yml`. CSP is not set yet: see `docs/security-hardening-checklist.md`.
