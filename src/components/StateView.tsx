import type { ReactNode } from "react";

// 모든 화면에서 같은 모양으로 쓰는 상태 화면 (로딩, 빈 상태, 오류, 오프라인 등)

type Kind = "loading" | "empty" | "error" | "offline" | "info";

const ICON: Record<Kind, string> = {
  loading: "⏳",
  empty: "🗿",
  error: "⚠️",
  offline: "📡",
  info: "ℹ️",
};

export function StateView({
  kind,
  title,
  description,
  action,
}: {
  kind: Kind;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      aria-busy={kind === "loading" || undefined}
      className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center"
    >
      <span aria-hidden className={`text-4xl ${kind === "loading" ? "animate-pulse" : ""}`}>
        {ICON[kind]}
      </span>
      <p className="text-base font-bold">{title}</p>
      {description && <p className="text-sm leading-relaxed text-stone-600">{description}</p>}
      {action}
    </div>
  );
}
