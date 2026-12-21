import type { MetadataRoute } from "next";

// 홈 화면에 추가할 때 쓰는 앱 정보 (PWA)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "돌하르방 도감",
    short_name: "하르방도감",
    description: "제주의 돌하르방을 직접 찾아가 사진으로 채우는 도감",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#3f4a3c",
    lang: "ko",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
