# Snoika pages on your domain (reverse proxy)

**Audience:** Your engineering team (Next.js App Router).  
**Goal:** Some URLs stay on **your** site; Snoika-published URLs are served **on the same domain** via server-side proxy (no redirect).

---

## What Snoika provides (GetSol / blog-template)

After deploy on branch `clients/getsol`:

| Item | Example |
|------|---------|
| Template origin | `https://<your-template-host>` (Vercel production URL) |
| Manifest API | `GET https://<your-template-host>/api/integration/published-paths` |
| Optional auth | `Authorization: Bearer <SNOIKA_INTEGRATION_MANIFEST_SECRET>` |

The manifest lists every path from **`/sitemap.xml` ∪ `/blog/sitemap.xml`**, normalized:

```json
{
  "version": 1,
  "publicBaseUrl": "https://www.yoursite.com",
  "pathCount": 25,
  "etag": "\"…\"",
  "paths": [{ "path": "/topics/yoga", "lastModified": "…" }],
  "warnings": []
}
```

Poll this API (or call your webhook after publish). **Do not** fetch it on every visitor request from the browser.

Reference implementation: [github.com/itbs-ai/marketing-proxy-lab](https://github.com/itbs-ai/marketing-proxy-lab) (`web/` folder).

---

## Step 1 — Environment variables

Add to Vercel / `.env.local`:

| Variable | Purpose |
|----------|---------|
| `TEMPLATE_ORIGIN` | Snoika template base URL (no trailing slash) |
| `MANIFEST_URL` | Full URL to `/api/integration/published-paths` |
| `MANIFEST_SECRET` | Bearer token if Snoika enabled manifest auth |
| `MANIFEST_POLL_MS` | Refresh interval (e.g. `300000` = 5 min) |
| `TEMPLATE_ASSET_PREFIX` | Usually `/blog-assets` |
| `MANIFEST_WEBHOOK_SECRET` | Optional: protects your revalidate route |
| `NEXT_PUBLIC_SITE_URL` | Your public site URL |

---

## Step 2 — Add `lib/manifest.ts`

- In-memory cache: `Set` of paths + `etag` + `fetchedAt`
- `ensureManifestLoaded()` — `fetch` manifest with `If-None-Match`, handle `304`
- `shouldProxyToTemplate(pathname)` — exact manifest path **or** sub-path (e.g. `/topics/yoga/hero.webp`)
- `invalidateManifestCache()` / `forceManifestRefresh()` for webhooks

Copy from reference: `marketing-proxy-lab/web/lib/manifest.ts`.

---

## Step 3 — Add `middleware.ts` (root of Next app)

1. `await ensureManifestLoaded()`
2. **Rewrite** (not redirect) to `TEMPLATE_ORIGIN` when:
   - `/_next/image` (Next.js image optimizer for template HTML)
   - `/blog-assets/*` (template `assetPrefix`)
   - Path in manifest or under a manifest path (**Snoika wins** over your `app/` routes on conflict)
3. `matcher`: include `/_next/image`; exclude your `/_next/static`, `favicon.ico`, `/api/integration/*`

Copy from reference: `marketing-proxy-lab/web/middleware.ts`.

---

## Step 4 — Add `next.config.ts` rewrite for images

On Vercel, `/_next/image` may run **before** middleware. Add a **beforeFiles** rewrite to the template:

```ts
beforeFiles: [
  {
    source: "/_next/image",
    destination: `${TEMPLATE_ORIGIN}/_next/image`,
  },
],
```

Set `images.unoptimized: true` on the customer app if you only use `<img>` locally.

Copy from reference: `marketing-proxy-lab/web/next.config.ts`.

---

## Step 5 — Optional webhook on your site

`POST /api/integration/revalidate-manifest` with `Authorization: Bearer MANIFEST_WEBHOOK_SECRET` → calls `forceManifestRefresh()`.

Snoika can call this after publish (configure URL in your ops later).

Copy from reference: `marketing-proxy-lab/web/app/api/integration/revalidate-manifest/route.ts`.

---

## Step 6 — Verify

| Check | Expected |
|-------|----------|
| `curl MANIFEST_URL` | JSON `version: 1`, `paths` includes `/topics/yoga` |
| Your local page (not in manifest) | Your layout, your assets |
| `/topics/yoga` on **your** domain | Sol/GetSol HTML, **same** browser URL |
| Network tab | `/blog-assets/*`, `/_next/image?...` return **200** on your domain |
| No CORS errors | Browser only talks to your domain; proxy is server-side |

**Acceptance criteria**

1. Published paths from manifest render correctly (text, images, styles).
2. Unpublished paths (e.g. `/about`) stay 100% your stack.
3. If the same path exists in manifest and in your `app/`, **Snoika content wins**.
4. Address bar never redirects to the template host.
5. Manifest refresh works via poll or webhook without redeploying your app.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Broken images on proxied pages | Proxy `/_next/image`, `/blog-assets`, and files under manifest paths |
| 400 on `/_next/image` | Add `next.config` **beforeFiles** rewrite to template |
| Your `/` shows template | `/` is in manifest; use another URL for marketing home or agree Snoika owns `/` |
| Stale paths after publish | Webhook or lower `MANIFEST_POLL_MS` |

---

## Appendix A — Copy-paste AI implementation prompt

Give the block below to your coding agent (Cursor, Claude, etc.) together with your repo. Replace placeholders in ALL CAPS.

```
You are integrating Snoika marketing pages into an existing Next.js 15 App Router site on the CUSTOMER_DOMAIN.

## Goal
- URLs listed in Snoika’s manifest must be served on CUSTOMER_DOMAIN via server-side rewrite to TEMPLATE_ORIGIN (no HTTP redirect).
- All other URLs remain the customer’s existing Next.js pages.
- On path conflicts, Snoika (manifest) wins over local app routes.
- Browser must not need cross-origin requests for HTML/CSS/JS/images on proxied pages.

## Snoika-side (already deployed by Snoika)
- TEMPLATE_ORIGIN = https://TEMPLATE_HOST
- MANIFEST_URL = https://TEMPLATE_HOST/api/integration/published-paths
- MANIFEST_SECRET = optional bearer token
- Template uses assetPrefix /blog-assets

## Tasks
1. Add environment variables: TEMPLATE_ORIGIN, MANIFEST_URL, MANIFEST_SECRET (if any), MANIFEST_POLL_MS (300000), TEMPLATE_ASSET_PREFIX=/blog-assets, MANIFEST_WEBHOOK_SECRET (optional), NEXT_PUBLIC_SITE_URL=https://CUSTOMER_DOMAIN

2. Create lib/manifest.ts:
   - Poll MANIFEST_URL on a timer; cache path Set + etag; support If-None-Match 304
   - shouldProxyToTemplate(path): true for exact manifest paths AND subpaths (e.g. /topics/yoga/hero.webp), but do not treat every URL as under manifest root "/" unless "/" is explicitly published
   - export invalidateManifestCache, forceManifestRefresh

3. Create middleware.ts at project root:
   - Rewrite to TEMPLATE_ORIGIN for: /_next/image, /blog-assets/*, and shouldProxyToTemplate paths
   - matcher includes /_next/image; excludes _next/static, favicon.ico, api/integration

4. Update next.config.ts:
   - images.unoptimized: true (if customer pages use plain img)
   - rewrites().beforeFiles: /_next/image -> TEMPLATE_ORIGIN/_next/image

5. Optional: app/api/integration/revalidate-manifest/route.ts POST with Bearer MANIFEST_WEBHOOK_SECRET calling forceManifestRefresh()

6. Do NOT use client-side redirect to template. Do NOT fetch manifest from browser JavaScript on every page view.

## Reference files (canonical)
Mirror behavior of:
- https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/lib/manifest.ts
- https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/middleware.ts
- https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/next.config.ts
- https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/app/api/integration/revalidate-manifest/route.ts

## Acceptance tests
- curl MANIFEST_URL returns JSON version 1 with /topics/yoga in paths
- CUSTOMER_DOMAIN/about (not in manifest) = customer UI only
- CUSTOMER_DOMAIN/topics/yoga = template HTML, URL unchanged
- CUSTOMER_DOMAIN/blog-assets/... and CUSTOMER_DOMAIN/_next/image?url=... return 200
- No CORS console errors on proxied page

Implement minimal diff; match project TypeScript and import style (@/ alias if present).
```

---

*Document version: December 2026 · GetSol / `clients/getsol` manifest API v1*