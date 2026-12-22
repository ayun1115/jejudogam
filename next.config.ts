import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 화면 테스트는 따로 빌드해요 (playwright.config.ts)
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // 도감 힌트 파일(data/hints.csv)을 배포할 때 함께 올려요
  outputFileTracingIncludes: { "/api/dex": ["./data/hints.csv"], "/api/dex/*": ["./data/hints.csv"], "/api/map": ["./data/hints.csv"] },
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
