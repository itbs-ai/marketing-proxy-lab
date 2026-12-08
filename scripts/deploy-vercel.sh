#!/usr/bin/env bash
# Full deploy to team Vercel (requires vercel login or VERCEL_TOKEN).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/web"
VC="${WEB}/node_modules/.bin/vercel"

if [[ ! -x "$VC" ]]; then
  echo "Install CLI: (cd web && npm install -D vercel)"
  exit 1
fi

if [[ -z "${VERCEL_TOKEN:-}" ]]; then
  if ! "$VC" whoami &>/dev/null; then
    echo "Run: vercel login   OR   export VERCEL_TOKEN=..."
    exit 1
  fi
fi

cd "$WEB"

# Link once: vercel link --scope snoika-48be2c2b --project marketing-proxy-lab
"$VC" pull --yes --environment=production 2>/dev/null || true

"$VC" deploy --prod --yes

echo "Set production env (once):"
echo "  vercel env add TEMPLATE_ORIGIN production"
echo "  vercel env add MANIFEST_URL production"
echo "  vercel env add MANIFEST_SECRET production"
echo "  vercel env add MANIFEST_WEBHOOK_SECRET production"
echo "  vercel env add NEXT_PUBLIC_SITE_URL production"