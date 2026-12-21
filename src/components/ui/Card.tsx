import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

/** 흰 카드: 모서리 24px, 아주 옅은 그림자, 테두리 없음 */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-card bg-surface p-5 shadow-soft", className)} {...rest} />;
}
