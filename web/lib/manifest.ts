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

/** Clears poll throttle so the next load refetches manifest (webhook / manual). */
export function invalidateManifestCache(): void {
  cache.fetchedAt = 0;
}

export async function forceManifestRefresh(): Promise<void> {
  invalidateManifestCache();
  await ensureManifestLoaded();
}

async function fetchManifestIntoCache(): Promise<void> {
  const manifestUrl = process.env.MANIFEST_URL?.trim();
  if (!manifestUrl) {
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

export async function ensureManifestLoaded(): Promise<void> {
  const manifestUrl = process.env.MANIFEST_URL?.trim();
  if (!manifestUrl) {
    return;
  }

  const pollMs = manifestPollMs();
  if (cache.fetchedAt > 0 && Date.now() - cache.fetchedAt < pollMs) {
    return;
  }

  await fetchManifestIntoCache();
}

export function isPublishedPath(pathname: string): boolean {
  return cache.paths.has(normalizePath(pathname));
}

/** Published page HTML may reference `/_next/image` and `/topics/foo/hero.webp` — proxy those too. */
export function shouldProxyToTemplate(pathname: string): boolean {
  const normalized = normalizePath(pathname);
  if (cache.paths.has(normalized)) {
    return true;
  }
  for (const published of cache.paths) {
    if (published === "/") {
      continue;
    }
    if (normalized.startsWith(`${published}/`)) {
      return true;
    }
  }
  return false;
}

export function templateOrigin(): string | null {
  const origin = process.env.TEMPLATE_ORIGIN?.trim().replace(/\/+$/, "");
  return origin || null;
}

/** Template `assetPrefix` (default `/blog-assets`). Proxy this prefix to template origin. */
export function templateAssetPrefix(): string {
  const raw = process.env.TEMPLATE_ASSET_PREFIX?.trim() || "/blog-assets";
  const normalized = raw.startsWith("/") ? raw : `/${raw}`;
  return normalized.replace(/\/+$/, "") || "/blog-assets";
}