import type { MetadataRoute } from "next";
import { brand, colors } from "@/lib/tokens";

// 홈 화면에 추가할 때 쓰는 앱 정보 (PWA)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.name,
    short_name: brand.name,
    description: `${brand.slogan} 돌하르방을 직접 찾아가 사진으로 채우는 도감`,
    start_url: "/",
    display: "standalone",
    background_color: colors.ivory,
    theme_color: colors.ivory,
    lang: "ko",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
