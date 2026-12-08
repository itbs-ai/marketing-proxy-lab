# Marketing proxy lab

Minimal **customer marketing site** (Next.js) that polls the blog-template **published-paths manifest** and **reverse-proxies** matching routes to the template origin — same URL on `:3000`, HTML from `:3001`.

## Documentation

**GetSol (hosted pages on getsol.app) — start here**

- [docs/marketing-proxy-integration-getsol-en.pdf](docs/marketing-proxy-integration-getsol-en.pdf) — copy-paste env vars + steps + AI prompt
- [docs/marketing-proxy-integration-getsol-en.md](docs/marketing-proxy-integration-getsol-en.md)
- [docs/getsol.env.example](docs/getsol.env.example)

**English (generic template)**

- [docs/marketing-proxy-integration-en.md](docs/marketing-proxy-integration-en.md)
- [docs/marketing-proxy-integration-en.pdf](docs/marketing-proxy-integration-en.pdf)

**Russian**

- [docs/integraciya-marketing-proxy.ru.md](docs/integraciya-marketing-proxy.ru.md)
- [docs/integraciya-marketing-proxy.ru.pdf](docs/integraciya-marketing-proxy.ru.pdf)
- **Full Next.js demo code:** [docs/nextjs-polny-kod.md](docs/nextjs-polny-kod.md)

Regenerate PDF: `cd docs && npx md-to-pdf <file>.md`

## Prerequisites

- Node.js 20+ (22 recommended for blog-template)
- [blog-template](https://github.com/itbs-ai/blog-template) on branch `clients/getsol` with working `PM_CONTENT_*` env (see template `.env.example`)

## Local run

### Terminal 1 — template (GetSol)

```bash
cd /path/to/blog-template
git checkout clients/getsol
# copy .env with PM_CONTENT_* from Vercel/staging
yarn install
yarn dev -p 3001
```

Smoke-check manifest:

```bash
curl -sS http://localhost:3001/api/integration/published-paths | head -c 400
```

### Terminal 2 — marketing proxy demo

```bash
cd sandbox/marketing-proxy-lab/web
cp env.local.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000):

| URL | Expected |
|-----|----------|
| `/` | Local home — **dark “Nexus Corp”** + yellow demo ribbon |
| `/about` | Local about — **light orange editorial** (still local shell) |
| Path from manifest (e.g. `/topics/yoga`) | **GetSol template** look, URL stays `:3000` |

Use the contrast: `/` vs `/about` vs `/topics/yoga` to see local vs proxied at a glance.

For faster manifest refresh while testing, set `MANIFEST_POLL_MS=60000` in `.env.local`.

## Environment (`web/.env.local`)

| Variable | Example | Purpose |
|----------|---------|---------|
| `TEMPLATE_ORIGIN` | `http://localhost:3001` | Blog-template origin for rewrites |
| `MANIFEST_URL` | `http://localhost:3001/api/integration/published-paths` | Published path list |
| `MANIFEST_SECRET` | (optional) | Bearer token if template sets `SNOIKA_INTEGRATION_MANIFEST_SECRET` |
| `MANIFEST_POLL_MS` | `60000` | Manifest refresh interval (ms) |

## Notes

- `/blog-assets/*` is always proxied (template `assetPrefix`).
- Without live PM API, set `PM_CONTENT_OFFLINE_FIXTURE=1` in blog-template `.env` — topic pages use dev fallbacks (manifest still lists branch-owned paths).
- For full PM content (articles), use GetSol `PM_CONTENT_*` from Vercel.
- Production customers should add webhooks later; polling is a fallback.