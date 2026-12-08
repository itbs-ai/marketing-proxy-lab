import { NextRequest, NextResponse } from "next/server";

import { forceManifestRefresh } from "@/lib/manifest";

function authorized(request: NextRequest): boolean {
  const secret = process.env.MANIFEST_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return false;
  }
  const header = request.headers.get("authorization")?.trim();
  if (!header?.toLowerCase().startsWith("bearer ")) {
    return false;
  }
  return header.slice(7).trim() === secret;
}

export async function POST(request: NextRequest) {
  if (!process.env.MANIFEST_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json(
      { error: "MANIFEST_WEBHOOK_SECRET not configured" },
      { status: 503 },
    );
  }

  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await forceManifestRefresh();

  return NextResponse.json({ revalidated: true });
}