import { cx } from "@/lib/cx";

/** 채움 성공 순간의 주황 도장 (0.3초 등장, 움직임 줄이기 설정이면 효과 없음) */
export function Stamp({ small, label = "수집" }: { small?: boolean; label?: string }) {
  return (
    <div
      aria-hidden
      className={cx(
        "flex animate-stamp items-center justify-center rounded-full border-persimmon bg-surface/90 font-extrabold text-persimmon-deep",
        small ? "size-12 border-[3px] text-caption" : "size-24 border-4 text-heading",
      )}
    >
      {label}
    </div>
  );
}
