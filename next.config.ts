import type { NextConfig } from "next";
const imageBases = ["https://storage-public.amirrezaansari.com"];
if (process.env.LIARA_PUBLIC_BASE_URL)
  imageBases.push(process.env.LIARA_PUBLIC_BASE_URL);
if (process.env.LIARA_ENDPOINT && process.env.LIARA_BUCKET_NAME) {
  const endpoint = process.env.LIARA_ENDPOINT.replace(/\/+$/, "");
  imageBases.push(
    `${endpoint.includes("://") ? endpoint : `https://${endpoint}`}/${process.env.LIARA_BUCKET_NAME}`,
  );
}
const nextConfig: NextConfig = {
  experimental: { agentUpgrade: "security" },
  output: "standalone",
  // Resolve metadata before the response for every visitor; catalog data is shared
  // within the request, so this also avoids stale robots tags after navigation.
  htmlLimitedBots: /.*/,
  distDir: process.env.NEXT_TEST_DIST_DIR || ".next",
  // Liara runs these outside Next.js; import tracing cannot discover them.
  outputFileTracingIncludes: {
    "/*": ["./scripts/healthcheck.mjs", "./scripts/cron-request.mjs"],
  },
  poweredByHeader: false,
  async rewrites() {
    return {
      // Preserve static assets and metadata routes such as /robots.txt.
      afterFiles: [{
        source: "/:filename([A-Za-z0-9_-]+\\.txt)",
        destination: "/api/enamad-verification/:filename",
      }],
    };
  },
  images: {
    remotePatterns: [...new Set(imageBases)].map((base) => {
      const url = new URL(base.includes("://") ? base : `https://${base}`);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      )
        throw new Error("Invalid storage image origin");
      return {
        protocol: "https" as const,
        hostname: url.hostname,
        port: url.port,
        pathname: `${url.pathname.replace(/\/+$/, "")}/**`,
        search: "",
      };
    }),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(process.env.DEPLOYMENT_ENV !== "production"
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
        ],
      },
      ...[
        "admin",
        "checkout",
        "cart",
        "login",
        "signup",
        "favorites",
        "account",
      ].map((path) => ({
        source: `/${path}/:path*`,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
};
export default nextConfig;
