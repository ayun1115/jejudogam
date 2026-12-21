import type { ReactNode } from "react";
import { CircleAlert, Info, Sparkles, WifiOff } from "lucide-react";
import { cx } from "@/lib/cx";

type Tone = "info" | "found" | "error" | "offline";

const STYLE: Record<Tone, { box: string; icon: ReactNode; role: "status" | "alert" }> = {
  info: { box: "bg-muted text-text", icon: <Info size={18} strokeWidth={2.2} />, role: "status" },
  found: {
    box: "bg-persimmon-soft text-persimmon-deep",
    icon: <Sparkles size={18} strokeWidth={2.2} />,
    role: "status",
  },
  // 오류는 항상 아이콘 + 글자 함께
  error: {
    box: "bg-surface text-error ring-1 ring-line",
    icon: <CircleAlert size={18} strokeWidth={2.4} />,
    role: "alert",
  },
  offline: { box: "bg-basalt text-ivory", icon: <WifiOff size={18} strokeWidth={2.2} />, role: "status" },
};

/** 화면 안에 넣는 짧은 안내 상자 */
export function Notice({ tone = "info", title, children }: { tone?: Tone; title: string; children?: ReactNode }) {
  const s = STYLE[tone];
  return (
    <div role={s.role} className={cx("flex gap-3 rounded-button px-4 py-3", s.box)}>
      <span aria-hidden className="mt-0.5 shrink-0">
        {s.icon}
      </span>
      <div>
        <p className="text-label font-bold">{title}</p>
        {children && <div className="mt-0.5 text-caption leading-relaxed opacity-90">{children}</div>}
      </div>
    </div>
  );
}
