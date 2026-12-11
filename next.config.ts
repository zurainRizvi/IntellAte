import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The stylesheet is small (~21 KB gzipped); inlining removes the render-blocking request.
  experimental: { inlineCss: true },
};

export default nextConfig;
