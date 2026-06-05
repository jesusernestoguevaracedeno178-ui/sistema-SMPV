import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ── Compression ──────────────────────────────────────────────
  compress: true,

  // ── Image Optimization ───────────────────────────────────────
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 768, 1024, 1280, 1536],
    minimumCacheTTL: 60 * 60 * 24, // 24h
  },

  // ── Experimental: React Compiler for automatic memoization ───
  experimental: {
    reactCompiler: true,
    optimizePackageImports: ["lucide-react"],
  },

  // ── Routing ──────────────────────────────────────────────────
  async rewrites() {
    return [
      { source: "/api/:path*/", destination: "http://localhost:8000/api/:path*/" },
      { source: "/api/:path*", destination: "http://localhost:8000/api/:path*/" },
      { source: "/admin/:path*/", destination: "http://localhost:8000/admin/:path*/" },
      { source: "/admin/:path*", destination: "http://localhost:8000/admin/:path*/" },
      { source: "/static/:path*", destination: "http://localhost:8000/static/:path*" },
    ];
  },
  async redirects() {
    return [];
  },
};

export default nextConfig;
