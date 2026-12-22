"use client";

import { FlaskConical } from "lucide-react";
import { cx } from "@/lib/cx";
import { setDemoMode, useDemoMode } from "@/lib/demo";

/** 지도 제목 옆 스위치. 내 정보의 "데모 위치 모드"와 같은 값을 써서, 한쪽을 바꾸면 함께 바뀌어요. */
export function DemoSwitch() {
  const on = useDemoMode();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="데모 위치 모드"
      onClick={() => setDemoMode(!on)}
      className={cx(
        "tap flex shrink-0 items-center gap-2 rounded-full pl-4 pr-2 text-label font-extrabold transition-colors",
        on ? "bg-basalt text-ivory" : "bg-surface text-basalt ring-1 ring-line",
      )}
    >
      {on ? "데모 켜짐" : "데모 꺼짐"}
      <span aria-hidden className={cx("flex h-6 w-10 items-center rounded-full p-0.5", on ? "justify-end bg-ivory" : "justify-start bg-text-soft")}>
        <span className={cx("size-5 rounded-full", on ? "bg-basalt" : "bg-surface")} />
      </span>
    </button>
  );
}

/** 데모 모드인 동안 지도(또는 목록) 위에 늘 보이는 표시 */
export function DemoBadge({ className }: { className?: string }) {
  if (!useDemoMode()) return null;
  return (
    <p
      data-testid="demo-badge"
      className={cx(
        "pointer-events-none flex w-fit items-center gap-1.5 rounded-full bg-basalt px-3 py-1.5 text-caption font-extrabold text-ivory shadow-lift",
        className,
      )}
    >
      <FlaskConical aria-hidden size={14} strokeWidth={2.6} />
      데모 사용 중
    </p>
  );
}
