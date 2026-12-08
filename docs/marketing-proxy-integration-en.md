# Integration guide: hosted pages on your website address

**Who this is for:** people on your team who run the website (often Next.js).  
**What you received:** a list URL (manifest), a hosting URL for our pages (template), and maybe a secret key.

---

## Part 1 — What we are doing (in plain language)

### The situation

Your company has its **own** website (home, pricing, about, product).  
We host **extra** pages for you (articles, topic pages, and similar). Each has its **own link**, for example:

`https://yoursite.com/topics/yoga`

You want visitors to stay on **yoursite.com** in the browser. You do **not** want a redirect to another domain.

### The idea

1. We give you a **list of links** that should show our content (updated when you publish).
2. On **your** server, you add a simple rule:  
   **if the link is on the list → show our page behind the scenes;**  
   **if not on the list → show your normal site.**
3. The visitor still sees `yoursite.com/...` in the address bar.

This is called a **reverse proxy** (or “rewrite”). It is not a redirect.

### What you get from us (credentials)

Your integration contact should send:

| What | Example | In plain words |
|------|---------|----------------|
| **Template URL** | `https://pages.example.cdn/...` | Where our pages actually live |
| **List URL (manifest)** | `https://pages.example.cdn/.../api/integration/published-paths` | The up-to-date list of paths on **your** domain |
| **List secret (optional)** | a long password | Send as `Authorization: Bearer …` when downloading the list |

The list returns JSON like:

```json
{
  "paths": [
    { "path": "/topics/yoga" },
    { "path": "/blog" }
  ]
}
```

You only need the `path` values (e.g. `/topics/yoga`). Refresh this list every few minutes, or when we ping your “refresh” URL after a publish (see optional step below). **Do not** download the list from the visitor’s browser on every page view.

### If the same link exists twice

If both you and we have a page at the same path (e.g. `/about`), **our list wins**: that URL shows our content. Plan your site menu accordingly, or use different paths for your own pages.

### When it is done

- Links **on the list** → look like our design, still under **your** domain, images and styles work.
- Links **not on the list** → unchanged, your design and your scripts.
- No “blocked by CORS” errors for normal page browsing (the browser only talks to your domain).

---

## Part 2 — How to build it (step by step)

Below assumes **Next.js (App Router)**. If you use nginx or Cloudflare instead, ask your integration contact for the equivalent rules; the **logic** is the same.

### Step 1 — Save the settings

In your hosting panel (e.g. Vercel → Environment Variables) or `.env.local`:

| Setting name | Put here |
|--------------|----------|
| `TEMPLATE_ORIGIN` | Template URL (no `/` at the end) |
| `MANIFEST_URL` | Full list URL |
| `MANIFEST_SECRET` | List secret, if we gave you one (otherwise leave empty) |
| `MANIFEST_POLL_MS` | How often to refresh the list in milliseconds (e.g. `300000` = 5 minutes) |
| `TEMPLATE_ASSET_PREFIX` | Almost always `/blog-assets` |
| `NEXT_PUBLIC_SITE_URL` | Your public site URL, e.g. `https://yoursite.com` |

Optional later:

| `MANIFEST_WEBHOOK_SECRET` | A password **you** choose; we call your refresh URL with it after publish |

---

### Step 2 — Download and remember the list

**In plain words:** your server keeps a copy of “which paths are ours” and refreshes it from `MANIFEST_URL` on a timer.

**What to add:** a small module (e.g. `lib/manifest.ts`) that:

- Fetches the list from `MANIFEST_URL` (with the bearer secret if needed).
- Stores paths in memory.
- Re-fetches only after `MANIFEST_POLL_MS` (or when you force refresh).

**Sample code:** use the `lib/manifest.ts` file from the integration sample package we sent (same folder structure as your Next app).

---

### Step 3 — Decide each request: yours or ours

**In plain words:** early on each request, check the path. If it is ours, pull the page from the template URL **inside the server** and send it to the browser as if it came from you. Use **rewrite**, not redirect.

**What to add:** `middleware.ts` in the root of the Next project.

It should send traffic to the template when the path is:

- on the list, or
- a **file under** a listed path (example: `/topics/yoga/hero.webp`),
- or `/blog-assets/...` (styles and scripts for our pages),
- or `/_next/image?...` (resized images for our pages).

Leave everything else (your `/_next/static`, your `/about`, etc.) alone.

**Sample code:** `middleware.ts` from the integration sample package.

**Important:** listed paths override your own pages with the same path.

---

### Step 4 — Fix images on our pages

**In plain words:** our HTML asks your domain for image URLs. Some of them must be forwarded to the template, or pictures break.

**What to add:** in `next.config.ts`, forward `/_next/image` to `{TEMPLATE_ORIGIN}/_next/image` (a “before files” rewrite). On many hosts this is required in addition to middleware.

**Sample code:** `next.config.ts` from the integration sample package.

---

### Step 5 — Optional: “refresh the list” URL

**In plain words:** after we publish a new page, you can refresh the path list immediately instead of waiting for the timer.

**What to add:** a private POST endpoint on your site (example path: `/api/integration/revalidate-manifest`). Only allow calls that send the password you set in `MANIFEST_WEBHOOK_SECRET`. That endpoint should clear the cached list and download it again.

We can call this URL after publish if you share it with your integration contact.

**Sample code:** `app/api/integration/revalidate-manifest/route.ts` from the sample package.

You can skip this step at first and rely on the 5-minute poll.

---

### Step 6 — Check that it works

| You open | You should see |
|----------|----------------|
| A page that is **only yours** (e.g. `/about`) | Your layout, your colors, your images |
| A path **on the list** (e.g. `/topics/yoga`) | Our page design, but the address bar still says `yoursite.com/...` |
| Browser developer tools → Network | No red CORS errors; requests to `/blog-assets/...` and images return success |

**Sign-off checklist**

1. Text and layout look correct on a listed path.  
2. Images and styles on that path load.  
3. Your own pages are unchanged.  
4. The browser never jumps to the template domain.  
5. After a new publish, the new path appears (within poll time or after refresh URL).

**Common issues**

| Problem | What to check |
|---------|----------------|
| Broken images on our pages | Step 3 and Step 4 (assets + image forwarding) |
| Your homepage shows our content | `/` may be on the list; use another URL for your home or align with us |
| New page not proxied yet | List not refreshed; wait or use Step 5 |

---

## Appendix — Prompt for an AI coding assistant

Copy everything inside the box below into Cursor, ChatGPT, Claude, etc. Replace the words in CAPS with your real values. Attach or paste the **sample code files** from your integration package (`lib/manifest.ts`, `middleware.ts`, `next.config.ts`, optional revalidate route).

```
We need a reverse proxy integration on our Next.js website.

BUSINESS GOAL
- Visitors stay on https://OUR_DOMAIN (same address bar).
- Some paths are hosted by our content partner; those paths must show partner HTML via server-side rewrite, not HTTP redirect.
- All other paths stay our existing site.
- If the same path exists on both sides, the partner’s published list wins.

VALUES WE RECEIVED
- Partner template base URL: https://PARTNER_TEMPLATE_HOST
- Published path list URL: https://PARTNER_TEMPLATE_HOST/api/integration/published-paths
- List API bearer token (if any): PARTNER_LIST_SECRET_OR_EMPTY
- Our public site URL: https://OUR_DOMAIN
- Partner static asset prefix: /blog-assets

IMPLEMENTATION (match the sample files we were given)
1. Environment variables: TEMPLATE_ORIGIN, MANIFEST_URL, MANIFEST_SECRET, MANIFEST_POLL_MS=300000, TEMPLATE_ASSET_PREFIX=/blog-assets, NEXT_PUBLIC_SITE_URL.
2. lib/manifest.ts — poll the list URL on a timer; cache paths; support optional bearer auth.
3. middleware.ts — rewrite to TEMPLATE_ORIGIN for: listed paths, files under listed paths, /blog-assets/*, /_next/image.
4. next.config.ts — beforeFiles rewrite /_next/image to TEMPLATE_ORIGIN/_next/image.
5. Optional POST route to force-refresh the cached list, secured with MANIFEST_WEBHOOK_SECRET.

RULES
- No redirect to PARTNER_TEMPLATE_HOST.
- Do not fetch the list from browser JavaScript on every page view.

ACCEPTANCE
- https://OUR_DOMAIN/our-page → only our UI.
- https://OUR_DOMAIN/a-listed-path → partner UI, URL still OUR_DOMAIN, images work.
- No CORS errors on the listed path.

Implement with minimal changes to our repo; follow our existing TypeScript and folder conventions.
```

---

*Integration guide · December 2026*