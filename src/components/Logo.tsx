import Image from "next/image";
import { brand } from "@/lib/tokens";

/** 원본 로고 이미지 그대로 (public/brand/logo-horizontal.webp, 1344×756) */
export function Logo({ width = 320, priority }: { width?: number; priority?: boolean }) {
  return (
    <Image
      src="/brand/logo-horizontal.webp"
      alt={`${brand.name} — ${brand.slogan}`}
      width={width}
      height={Math.round((width * 756) / 1344)}
      priority={priority}
    />
  );
}
