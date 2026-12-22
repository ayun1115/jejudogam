import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { SilhouetteKind } from "@/lib/dex";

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

/**
 * 아직 못 찾은 돌하르방: 진한 실루엣만 보여줘요.
 * 특징이 있는 돌하르방은 전용 실루엣(거의 정사각형인 그림)을 같은 높이로 보여줘요.
 */
export function MysteryHarubang({ kind, className }: { kind?: SilhouetteKind; className?: string }) {
  if (!kind) return <HarubangSilhouette className={cx("bg-text-soft", className)} />;
  const image = `url(/silhouettes/${kind}.svg) center / contain no-repeat`;
  return (
    <div data-testid={`silhouette-${kind}`} className={cx("relative aspect-[61/100]", className)}>
      <div className="absolute inset-y-0 -inset-x-[30%] bg-text-soft" style={{ mask: image, WebkitMask: image }} />
    </div>
  );
}
