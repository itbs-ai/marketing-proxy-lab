# Next.js — полный исходник демо (marketing-proxy-lab/web)

Скопируйте в свой проект: минимум **middleware.ts** + **lib/manifest.ts** + **.env.local**.

## `middleware.ts`
```
import { NextRequest, NextResponse } from "next/server";

import {
  ensureManifestLoaded,
  isPublishedPath,
  templateOrigin,
} from "./lib/manifest";

function rewriteToTemplate(request: NextRequest): NextResponse | null {
  const origin = templateOrigin();
  if (!origin) {
    return null;
  }

  const incoming = request.nextUrl;
  const target = new URL(
    `${incoming.pathname}${incoming.search}`,
    `${origin}/`,
  );
  return NextResponse.rewrite(target);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/blog-assets")) {
    return rewriteToTemplate(request) ?? NextResponse.next();
  }

  await ensureManifestLoaded();

  if (isPublishedPath(pathname)) {
    return rewriteToTemplate(request) ?? NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};```

## `lib/manifest.ts`
```
export type ManifestPath = {
  path: string;
  lastModified?: string;
};

type ManifestBody = {
  etag?: string;
  paths?: ManifestPath[];
};

type ManifestCache = {
  paths: Set<string>;
  etag: string | null;
  fetchedAt: number;
};

const cache: ManifestCache = {
  paths: new Set(),
  etag: null,
  fetchedAt: 0,
};

function normalizePath(pathname: string): string {
  const withLeading = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (withLeading.length > 1 && withLeading.endsWith("/")) {
    return withLeading.slice(0, -1);
  }
  return withLeading;
}

function manifestPollMs(): number {
  const raw = process.env.MANIFEST_POLL_MS?.trim();
  const parsed = raw ? Number(raw) : 3_600_000;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3_600_000;
}

export async function ensureManifestLoaded(): Promise<void> {
  const manifestUrl = process.env.MANIFEST_URL?.trim();
  if (!manifestUrl) {
    return;
  }

  const pollMs = manifestPollMs();
  if (cache.fetchedAt > 0 && Date.now() - cache.fetchedAt < pollMs) {
    return;
  }

  const headers = new Headers();
  const secret = process.env.MANIFEST_SECRET?.trim();
  if (secret) {
    headers.set("Authorization", `Bearer ${secret}`);
  }
  if (cache.etag) {
    headers.set("If-None-Match", cache.etag);
  }

  const response = await fetch(manifestUrl, {
    headers,
    cache: "no-store",
  });

  cache.fetchedAt = Date.now();

  if (response.status === 304) {
    return;
  }

  if (!response.ok) {
    console.warn(
      `[marketing-proxy-lab] manifest fetch failed: ${response.status} ${manifestUrl}`,
    );
    return;
  }

  const body = (await response.json()) as ManifestBody;
  const etag =
    body.etag?.trim() || response.headers.get("etag")?.trim() || null;
  const paths = new Set<string>();

  for (const entry of body.paths ?? []) {
    if (entry?.path) {
      paths.add(normalizePath(entry.path));
    }
  }

  cache.paths = paths;
  cache.etag = etag;
}

export function isPublishedPath(pathname: string): boolean {
  return cache.paths.has(normalizePath(pathname));
}

export function templateOrigin(): string | null {
  const origin = process.env.TEMPLATE_ORIGIN?.trim().replace(/\/+$/, "");
  return origin || null;
}```

## `next.config.ts`
```
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;```

## `env.local.example`
```
TEMPLATE_ORIGIN=http://localhost:3001
MANIFEST_URL=http://localhost:3001/api/integration/published-paths
MANIFEST_SECRET=
MANIFEST_POLL_MS=60000```

## `package.json`
```
{
  "name": "marketing-proxy-lab-web",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 3000",
    "build": "next build",
    "start": "next start -p 3000",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "15.1.11",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "typescript": "^5"
  }
}```

## `tsconfig.json`
```
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}```

## `app/globals.css`
```
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
}

body {
  font-family:
    "Segoe UI",
    system-ui,
    -apple-system,
    sans-serif;
  -webkit-font-smoothing: antialiased;
}

a {
  color: inherit;
}```

## `app/layout.tsx`
```
import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Nexus Corp — marketing proxy demo",
  description: "Demo customer site with Snoika path proxy on localhost:3000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}```

## `app/(customer)/layout.tsx`
```
import Link from "next/link";

import chrome from "./site-chrome.module.css";

export default function CustomerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={chrome.shell}
      style={
        {
          "--chrome-bg": "#0f172a",
          "--chrome-fg": "#f8fafc",
          "--chrome-muted": "#94a3b8",
          "--chrome-border": "rgba(255, 255, 255, 0.12)",
        } as React.CSSProperties
      }
    >
      <div className={chrome.demoRibbon}>
        Демо: этот каркас только на локальных страницах (:3000). Path из manifest
        открывает дизайн blog-template без смены URL.
      </div>
      <header className={chrome.header}>
        <Link href="/" className={chrome.logo}>
          <span className={chrome.logoMark}>NX</span>
          Nexus Corp
          <span className={chrome.portBadge}>localhost:3000</span>
        </Link>
        <nav className={chrome.nav} aria-label="Main">
          <Link href="/">Главная</Link>
          <Link href="/about">О компании</Link>
          <a href="/topics/yoga">Прокси: /topics/yoga</a>
          <a href="/topics/meditation">Прокси: meditation</a>
        </nav>
      </header>
      <main className={chrome.main}>{children}</main>
      <footer className={chrome.footer}>
        Marketing proxy lab — клиентский сайт (не Snoika template)
      </footer>
    </div>
  );
}```

## `app/(customer)/page.tsx`
```
import Link from "next/link";

import styles from "./home.module.css";

export default function HomePage() {
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowDot} aria-hidden />
          Локальный маркетинг · свой дизайн
        </p>
        <h1 className={styles.heroTitle}>
          Сайт клиента <span>Nexus Corp</span>
        </h1>
        <p className={styles.lead}>
          Тёмная тема и этот каркас — только здесь. Если path есть в manifest
          Snoika, middleware отдаёт страницу с :3001, а адресная строка
          остаётся <strong>localhost:3000</strong>.
        </p>

        <div className={styles.compare}>
          <article className={`${styles.card} ${styles.cardLocal}`}>
            <p className={styles.cardLabel}>Локально · не в manifest</p>
            <h2>Свой UI</h2>
            <p>
              Роуты вроде <code>/</code> и <code>/about</code> — полностью ваш
              Next.js, другая палитра и вёрстка.
            </p>
          </article>
          <article className={`${styles.card} ${styles.cardProxy}`}>
            <p className={styles.cardLabel}>Прокси · из manifest</p>
            <h2>Дизайн template</h2>
            <p>
              Например <code>/topics/yoga</code> — внешне сайт GetSol (светлый
              template), но URL по-прежнему на порту 3000.
            </p>
          </article>
        </div>

        <div className={styles.samples}>
          <Link href="/about" className={`${styles.sampleLink} ${styles.sampleLocal}`}>
            /about — локальная страница
          </Link>
          <Link
            href="/topics/yoga"
            className={`${styles.sampleLink} ${styles.sampleProxy}`}
          >
            /topics/yoga
          </Link>
          <Link
            href="/topics/breathing"
            className={`${styles.sampleLink} ${styles.sampleProxy}`}
          >
            /topics/breathing
          </Link>
        </div>

        <pre className={styles.flow}>
          <strong>Проверка:</strong> открой /about → тёмный Nexus + жёлтая лента.
          {"\n"}
          затем /topics/yoga → другой сайт (template), URL без :3001.
        </pre>
      </div>
    </div>
  );
}```

## `app/(customer)/home.module.css`
```
.page {
  background:
    radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99, 102, 241, 0.35), transparent),
    #0b1120;
  color: #e2e8f0;
  padding: 2.5rem 1.5rem 4rem;
}

.inner {
  max-width: 56rem;
  margin: 0 auto;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: #22d3ee;
  margin-bottom: 1rem;
}

.eyebrowDot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: #22d3ee;
  box-shadow: 0 0 12px #22d3ee;
}

.heroTitle {
  font-size: clamp(2rem, 5vw, 3.25rem);
  font-weight: 800;
  line-height: 1.1;
  margin: 0 0 1rem;
  letter-spacing: -0.03em;
}

.heroTitle span {
  background: linear-gradient(90deg, #67e8f9, #a5b4fc);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.lead {
  font-size: 1.125rem;
  line-height: 1.6;
  color: #94a3b8;
  max-width: 40rem;
  margin: 0 0 2.5rem;
}

.compare {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1.25rem;
  margin-bottom: 2.5rem;
}

.card {
  border-radius: 1rem;
  padding: 1.5rem;
  border: 1px solid transparent;
}

.cardLocal {
  background: rgba(34, 211, 238, 0.08);
  border-color: rgba(34, 211, 238, 0.35);
}

.cardProxy {
  background: rgba(167, 139, 250, 0.08);
  border-color: rgba(167, 139, 250, 0.35);
}

.cardLabel {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 0.75rem;
}

.cardLocal .cardLabel {
  color: #22d3ee;
}

.cardProxy .cardLabel {
  color: #c4b5fd;
}

.card h2 {
  font-size: 1.25rem;
  margin: 0 0 0.5rem;
}

.card p {
  font-size: 0.875rem;
  line-height: 1.5;
  margin: 0;
  color: #cbd5e1;
}

.samples {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.sampleLink {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  border-radius: 0.5rem;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 600;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.sampleLink:hover {
  transform: translateY(-1px);
}

.sampleLocal {
  background: #164e63;
  color: #cffafe;
  border: 1px solid #0891b2;
}

.sampleProxy {
  background: #4c1d95;
  color: #ede9fe;
  border: 1px solid #7c3aed;
}

.sampleProxy::after {
  content: "→ template";
  font-size: 0.6875rem;
  font-weight: 500;
  opacity: 0.8;
}

.flow {
  margin-top: 2rem;
  padding: 1.25rem 1.5rem;
  border-radius: 0.75rem;
  background: rgba(15, 23, 42, 0.8);
  border: 1px dashed rgba(148, 163, 184, 0.35);
  font-family: ui-monospace, monospace;
  font-size: 0.8125rem;
  line-height: 1.7;
  color: #94a3b8;
}

.flow strong {
  color: #e2e8f0;
}```

## `app/(customer)/site-chrome.module.css`
```
.shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.demoRibbon {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
  color: #422006;
  text-align: center;
  padding: 0.5rem 1rem;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid var(--chrome-border, rgba(255, 255, 255, 0.12));
  background: var(--chrome-bg, #0f172a);
  color: var(--chrome-fg, #f8fafc);
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
  font-weight: 700;
  font-size: 1.125rem;
}

.logoMark {
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  background: linear-gradient(135deg, #22d3ee, #6366f1);
  display: grid;
  place-items: center;
  font-size: 0.75rem;
  font-weight: 800;
  color: #0f172a;
}

.portBadge {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 0.25rem 0.5rem;
  border-radius: 999px;
  background: rgba(34, 211, 238, 0.15);
  color: #67e8f9;
  border: 1px solid rgba(34, 211, 238, 0.35);
}

.nav {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.nav a {
  text-decoration: none;
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  opacity: 0.85;
  transition: background 0.15s ease;
}

.nav a:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.08);
}

.nav a[data-active="true"] {
  background: rgba(255, 255, 255, 0.12);
  opacity: 1;
}

.main {
  flex: 1;
}

.footer {
  padding: 1rem 1.5rem;
  font-size: 0.75rem;
  text-align: center;
  border-top: 1px solid var(--chrome-border, rgba(255, 255, 255, 0.12));
  background: var(--chrome-bg, #0f172a);
  color: var(--chrome-muted, #94a3b8);
}```

## `app/(customer)/about/page.tsx`
```
import Link from "next/link";

import styles from "./about.module.css";

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <section className={styles.heroBand}>
        <div className={styles.heroInner}>
          <p className={styles.heroLabel}>Локальный роут · не в manifest</p>
          <h1 className={styles.heroTitle}>О компании Nexus</h1>
          <p className={styles.heroText}>
            Светлая «редакционная» страница — намеренно не похожа на главную и
            на проксируемый GetSol-template. Так видно, что маркетинг остаётся у
            клиента.
          </p>
        </div>
      </section>

      <div className={styles.content}>
        <h2>Зачем два разных локальных экрана</h2>
        <p>
          Главная — тёмный tech-лендинг, эта страница — тёплый корпоративный
          стиль. Оба живут только на порту 3000 и не попадают в published-paths.
        </p>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <strong>2</strong>
            <span>локальных URL</span>
          </div>
          <div className={styles.stat}>
            <strong>∞</strong>
            <span>из manifest</span>
          </div>
          <div className={styles.stat}>
            <strong>1</strong>
            <span>URL в браузере</span>
          </div>
        </div>

        <p>
          Откройте ссылку на topic в шапке: оформление сменится на template с
          :3001, но домен в строке не изменится.
        </p>

        <p className={styles.note}>
          Если topic отдаёт 500 — проверьте <code>PM_CONTENT_*</code> в
          blog-template на :3001. Manifest и proxy при этом уже работают.
        </p>

        <Link href="/" className={styles.back}>
          ← На главную (тёмная тема)
        </Link>
      </div>
    </div>
  );
}```

## `app/(customer)/about/about.module.css`
```
.page {
  background: #faf6f1;
  color: #3d2c29;
  min-height: 100%;
}

.heroBand {
  background: linear-gradient(120deg, #c2410c 0%, #ea580c 45%, #f97316 100%);
  color: #fff7ed;
  padding: 3rem 1.5rem;
}

.heroInner {
  max-width: 40rem;
  margin: 0 auto;
}

.heroLabel {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  opacity: 0.9;
  margin-bottom: 0.75rem;
}

.heroTitle {
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(2.25rem, 4vw, 3rem);
  font-weight: 400;
  line-height: 1.15;
  margin: 0 0 1rem;
}

.heroText {
  font-size: 1.0625rem;
  line-height: 1.65;
  opacity: 0.95;
  margin: 0;
}

.content {
  max-width: 40rem;
  margin: 0 auto;
  padding: 2.5rem 1.5rem 4rem;
}

.content h2 {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.5rem;
  font-weight: 400;
  margin: 0 0 1rem;
  color: #9a3412;
}

.content p {
  line-height: 1.7;
  margin: 0 0 1.25rem;
  color: #57534e;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin: 2rem 0;
}

.stat {
  text-align: center;
  padding: 1.25rem 0.75rem;
  background: #fff;
  border-radius: 0.75rem;
  border: 1px solid #e7e5e4;
  box-shadow: 0 4px 24px rgba(120, 53, 15, 0.06);
}

.stat strong {
  display: block;
  font-size: 1.75rem;
  color: #c2410c;
  font-weight: 700;
}

.stat span {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #78716c;
}

.back {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 1.5rem;
  padding: 0.625rem 1.125rem;
  background: #292524;
  color: #fafaf9;
  text-decoration: none;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 600;
}

.back:hover {
  background: #1c1917;
}

.note {
  margin-top: 2rem;
  padding: 1rem 1.25rem;
  background: #ffedd5;
  border-left: 4px solid #ea580c;
  border-radius: 0 0.5rem 0.5rem 0;
  font-size: 0.875rem;
  color: #7c2d12;
}```

