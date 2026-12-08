# GetSol — integration guide (hosted pages on getsol.app)

**Who this is for:** your team that runs **getsol.app** (Next.js).  
**Sample code (public):** [github.com/itbs-ai/marketing-proxy-lab](https://github.com/itbs-ai/marketing-proxy-lab) — copy files from the `web/` folder.

---

## Part 1 — What we are doing (in plain language)

### The situation

**getsol.app** is your main website (home, app download, product pages).  
We host additional Sol content pages (topics, blog, and similar). Example:

`https://getsol.app/topics/yoga`

Visitors should stay on **getsol.app** in the browser — not be sent to another domain.

### The idea

1. We maintain a **list of paths** that should show Sol-hosted pages (updates when you publish).
2. On **your** Next.js server you add a rule:  
   **if the path is on the list → show our page behind the scenes;**  
   **otherwise → your normal getsol.app site.**
3. The address bar still shows `getsol.app/...` (this is a **rewrite**, not a redirect).

### Your values (already filled in)

| What | Value |
|------|--------|
| **Your public site** | `https://getsol.app` |
| **Template URL** (where our HTML lives) | `https://getsol-xi.vercel.app` |
| **Path list URL (manifest)** | `https://getsol-xi.vercel.app/api/integration/published-paths` |
| **List API secret** | *(none — leave empty)* |
| **Static asset prefix** | `/blog-assets` |
| **Refresh list every** | 5 minutes (`300000` ms) |

Quick check in a terminal:

```bash
curl -sS 'https://getsol-xi.vercel.app/api/integration/published-paths' | head -c 200
```

You should see JSON with `"paths"` including `/topics/yoga`.

### If the same path exists twice

If both you and we have a page at the same path, **the list wins** (Sol content is shown). Use different paths for pages that must stay 100% yours.

### Done when

- Listed paths (e.g. `/topics/yoga`) look like Sol pages, still on **getsol.app**, with images and styles.
- Your own paths (e.g. marketing `/about`) stay your UI.
- No CORS errors in the browser for normal browsing.

---

## Part 2 — How to build it on getsol.app

### Step 1 — Copy these environment variables

Paste into **Vercel → getsol.app project → Settings → Environment Variables** (Production + Preview) or into `.env.local` for local testing.

```env
TEMPLATE_ORIGIN=https://getsol-xi.vercel.app
MANIFEST_URL=https://getsol-xi.vercel.app/api/integration/published-paths
MANIFEST_SECRET=
MANIFEST_POLL_MS=300000
TEMPLATE_ASSET_PREFIX=/blog-assets
NEXT_PUBLIC_SITE_URL=https://getsol.app
```

Optional (only if you add the refresh URL in Step 5 — pick a long random password and paste the same value here):

```env
MANIFEST_WEBHOOK_SECRET=
```

---

### Step 2 — Path list module

**In plain words:** your server downloads the path list from `MANIFEST_URL` every 5 minutes and keeps it in memory.

**What to do:** copy this file into your Next.js repo (same path):

| Sample file | Your repo |
|-------------|-----------|
| [web/lib/manifest.ts](https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/lib/manifest.ts) | `lib/manifest.ts` |

---

### Step 3 — Request routing (middleware)

**In plain words:** for each visit, if the URL is on the list (or is an image/style file for those pages), load content from `https://getsol-xi.vercel.app` on the server. Do **not** redirect the browser.

**What to do:** copy to the **root** of your Next app:

| Sample file | Your repo |
|-------------|-----------|
| [web/middleware.ts](https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/middleware.ts) | `middleware.ts` |

---

### Step 4 — Image forwarding

**In plain words:** Sol pages load images via your domain; this config forwards those image requests to the template so pictures do not break.

**What to do:** merge into your `next.config.ts` using the sample:

| Sample file | Your repo |
|-------------|-----------|
| [web/next.config.ts](https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/next.config.ts) | `next.config.ts` |

(`TEMPLATE_ORIGIN` from Step 1 must be set at build time on Vercel.)

---

### Step 5 — Optional: refresh list after publish

**In plain words:** after a new page is published, you can refresh the path list immediately instead of waiting 5 minutes.

**What to do:** copy the route (set `MANIFEST_WEBHOOK_SECRET` in Step 1 first):

| Sample file | Your repo |
|-------------|-----------|
| [web/app/api/integration/revalidate-manifest/route.ts](https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/app/api/integration/revalidate-manifest/route.ts) | `app/api/integration/revalidate-manifest/route.ts` |

Share your refresh URL with your Sol integration contact, for example:

`POST https://getsol.app/api/integration/revalidate-manifest`  
Header: `Authorization: Bearer <your MANIFEST_WEBHOOK_SECRET>`

You can skip Step 5 at first.

---

### Step 6 — Verify on getsol.app

| Open | Expect |
|------|--------|
| `https://getsol.app/<your-page-not-on-list>` | Your design only |
| `https://getsol.app/topics/yoga` | Sol topic layout, URL still `getsol.app` |
| DevTools → Network | `/blog-assets/...` and images → success (no CORS) |

**Sign-off**

1. Sol pages on the list render text, images, CSS.  
2. Your pages off the list are unchanged.  
3. Browser never navigates to `getsol-xi.vercel.app` visibly.  
4. New publishes appear within 5 minutes (or after refresh URL).

| Problem | Fix |
|---------|-----|
| Broken images on `/topics/...` | Steps 3 + 4 deployed, redeploy after env vars |
| Home shows Sol content | `/` may be on the list — align paths with your team |
| New topic missing | Wait for poll or enable Step 5 |

---

## Appendix — AI assistant prompt (GetSol, copy all)

Paste into Cursor / Claude / ChatGPT with your **getsol.app** repo open. Sample code: [marketing-proxy-lab/web](https://github.com/itbs-ai/marketing-proxy-lab/tree/main/web).

```
Integrate Sol hosted pages into our existing Next.js app for https://getsol.app.

GOAL
- Visitors always see https://getsol.app in the address bar.
- Paths from the published-paths manifest are served via server-side rewrite from the template origin (no HTTP redirect).
- All other paths stay our current getsol.app site.
- If the same path exists twice, the manifest wins.

USE THESE EXACT SETTINGS
TEMPLATE_ORIGIN=https://getsol-xi.vercel.app
MANIFEST_URL=https://getsol-xi.vercel.app/api/integration/published-paths
MANIFEST_SECRET=
MANIFEST_POLL_MS=300000
TEMPLATE_ASSET_PREFIX=/blog-assets
NEXT_PUBLIC_SITE_URL=https://getsol.app

COPY OR ADAPT THESE SAMPLE FILES (public repo)
- lib/manifest.ts from https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/lib/manifest.ts
- middleware.ts from https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/middleware.ts
- next.config.ts from https://github.com/itbs-ai/marketing-proxy-lab/blob/main/web/next.config.ts
Optional: app/api/integration/revalidate-manifest/route.ts

RULES
- Rewrite, not redirect, to TEMPLATE_ORIGIN.
- Proxy /blog-assets/*, /_next/image, and files under manifest paths.
- Do not fetch MANIFEST_URL from browser code on every page view.

ACCEPTANCE
- https://getsol.app/topics/yoga → Sol page, same URL, images OK
- A getsol.app-only page → our UI unchanged
- No CORS errors on /topics/yoga

Minimal diff; match our repo style.
```

---

*GetSol integration · December 2026*