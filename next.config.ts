import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 화면 테스트는 따로 빌드해요 (playwright.config.ts)
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
