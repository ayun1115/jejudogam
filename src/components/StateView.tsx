import type { ReactNode } from "react";
import { CircleAlert, Info, LoaderCircle, WifiOff } from "lucide-react";
import { HarubangSilhouette } from "@/components/ui/Harubang";
import { cx } from "@/lib/cx";

// 모든 화면에서 같은 모양으로 쓰는 상태 화면 (로딩, 빈 상태, 오류, 오프라인, 안내)
type Kind = "loading" | "empty" | "error" | "offline" | "info";

function KindIcon({ kind }: { kind: Kind }) {
  const common = { "aria-hidden": true, size: 28, strokeWidth: 2.2 } as const;
  switch (kind) {
    case "loading":
      return <LoaderCircle {...common} className="animate-spin text-basalt" />;
    case "error":
      return <CircleAlert {...common} className="text-error" />;
    case "offline":
      return <WifiOff {...common} className="text-basalt" />;
    case "info":
      return <Info {...common} className="text-basalt" />;
    case "empty":
      return <HarubangSilhouette className="w-12 bg-line" />;
  }
}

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
      className="flex animate-fade-in flex-col items-center gap-3 rounded-card bg-surface px-6 py-10 text-center shadow-soft"
    >
      <span className={cx("flex size-16 items-center justify-center rounded-full bg-ivory")}>
        <KindIcon kind={kind} />
      </span>
      <p className={cx("text-heading font-extrabold", kind === "error" ? "text-error" : "text-basalt")}>
        {title}
      </p>
      {description && <p className="text-label leading-relaxed text-text">{description}</p>}
      {action}
    </div>
  );
}
