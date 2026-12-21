"use client";

import { FlaskConical } from "lucide-react";
import { useDemoMode } from "@/lib/demo";

/** 데모 모드일 때 화면 맨 위에 크게 보이는 띠 */
export function DemoBanner({ allowed }: { allowed: boolean }) {
  const on = useDemoMode();
  if (!allowed || !on) return null;
  return (
    <div
      role="status"
      data-testid="demo-banner"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-basalt px-4 py-3 text-ivory"
    >
      <FlaskConical aria-hidden size={22} strokeWidth={2.4} />
      <span className="text-title font-extrabold tracking-wider">데모</span>
      <span className="text-label font-semibold opacity-80">위치 확인을 건너뛰어요</span>
    </div>
  );
}
