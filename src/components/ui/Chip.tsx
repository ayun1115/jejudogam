import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/** 지역 필터 같은 선택 칩 (완전히 둥근 모양) */
export function Chip({
  selected,
  onClick,
  children,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        "tap inline-flex shrink-0 items-center rounded-full px-4 text-label font-bold transition-colors",
        selected ? "bg-basalt text-ivory" : "bg-surface text-text ring-1 ring-line active:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

type BadgeTone = "neutral" | "found" | "demo";

const TONE: Record<BadgeTone, string> = {
  neutral: "bg-muted text-text",
  // 수집 완료 등 "발견" 순간에만 주황
  found: "bg-persimmon-soft text-persimmon-deep",
  demo: "bg-basalt text-ivory",
};

/** 상태를 알려주는 작은 배지 (누르는 요소 아님) */
export function Badge({
  tone = "neutral",
  icon,
  children,
}: {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-bold",
        TONE[tone],
      )}
    >
      {icon}
      {children}
    </span>
  );
}
