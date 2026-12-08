import type { NextConfig } from "next";

const templateOrigin = process.env.TEMPLATE_ORIGIN?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  images: {
    // Proxied template HTML uses `/_next/image`; local optimizer must not intercept.
    unoptimized: true,
  },
  async rewrites() {
    const empty = { beforeFiles: [], afterFiles: [], fallback: [] };
    if (!templateOrigin) {
      return empty;
    }
    return {
      ...empty,
      beforeFiles: [
        {
          source: "/_next/image",
          destination: `${templateOrigin}/_next/image`,
        },
      ],
    };
  },
};

export default nextConfig;