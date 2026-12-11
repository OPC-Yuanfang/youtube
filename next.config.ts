import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import { join } from "node:path";

// The platform's lib/shipsite-funnel.js is missing from this scaffold (hand_off filed), so the
// import in components/SiteEvents.tsx does not resolve and no build can run. While the file does
// not exist, route the specifier to the site's stand-in lib/site-funnel.js; once the platform
// writes its canonical file the alias is simply not applied and its delegate wins untouched.
const funnelAlias: Record<string, string> = existsSync(join(process.cwd(), "lib", "shipsite-funnel.js"))
  ? {}
  : {
      "../lib/shipsite-funnel": "./lib/site-funnel.js",
      "./shipsite-funnel": "./lib/site-funnel.js",
      "lib/shipsite-funnel": "./lib/site-funnel.js",
    };

const nextConfig: NextConfig = {
  output: "export",
  distDir: "dist",
  // Route contracts and canonical URLs are normalized to a trailing slash by
  // the engine, so the exported file layout has to match them exactly.
  trailingSlash: true,
  turbopack: {
    root: process.cwd(),
    resolveAlias: funnelAlias,
  },
  experimental: {
    cpus: 2,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
