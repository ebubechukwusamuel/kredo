import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The receipt PDF reads these fonts when it runs
  // Pages that are switched off. Their records are kept.
  async redirects() {
    return [{ source: "/expenses/:path*", destination: "/dashboard", permanent: false }]
  },
  // The receipt PDF reads these fonts when it runs
  outputFileTracingIncludes: { "/**": ["./src/lib/fonts/*.ttf"] },
  // Clients can attach up to 4MB of files to a project request
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
};

export default nextConfig;
