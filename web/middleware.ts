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
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/integration).*)"],
};