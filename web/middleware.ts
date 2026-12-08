import { NextRequest, NextResponse } from "next/server";

import {
  ensureManifestLoaded,
  shouldProxyToTemplate,
  templateAssetPrefix,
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
  const assetPrefix = templateAssetPrefix();

  await ensureManifestLoaded();

  // Next/Image optimizer URLs in proxied HTML point at `/_next/image`, not `/blog-assets`.
  if (pathname === "/_next/image" || pathname.startsWith("/_next/image/")) {
    return rewriteToTemplate(request) ?? NextResponse.next();
  }

  if (pathname === assetPrefix || pathname.startsWith(`${assetPrefix}/`)) {
    return rewriteToTemplate(request) ?? NextResponse.next();
  }

  // Path conflicts: manifest paths (and their assets) win over local routes (Snoika-first).
  if (shouldProxyToTemplate(pathname)) {
    return rewriteToTemplate(request) ?? NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/_next/image",
    "/_next/image/:path*",
    "/((?!_next/static|favicon.ico|api/integration).*)",
  ],
};