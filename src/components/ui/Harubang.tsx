import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/lib/cx";

// 돌하르방 실루엣 모양으로 오려내는 마스크 (public/brand/harubang-mask.png)
const MASK: CSSProperties = {
  maskImage: "url(/brand/harubang-mask.png)",
  WebkitMaskImage: "url(/brand/harubang-mask.png)",
  maskSize: "100% 100%",
  WebkitMaskSize: "100% 100%",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
};

/** 돌하르방 실루엣 (색은 className의 bg-* 이름으로) */
export function HarubangSilhouette({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cx("relative aspect-[61/100]", className)} style={MASK}>
      {children}
    </div>
  );
}

/** 실루엣 모양 안에 사진을 넣어요 */
export function HarubangPhoto({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className={cx("relative aspect-[61/100] bg-muted", className)} style={MASK}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 사용자 사진(서명 주소)이라 기본 img 사용 */}
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}
