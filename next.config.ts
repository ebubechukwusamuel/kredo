import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Clients can attach up to 4MB of files to a project request
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
};

export default nextConfig;
