"use client";

import { useDemoMode } from "@/lib/demo";

/** 데모 모드일 때 화면 맨 위에 크게 보이는 띠 */
export function DemoBanner({ allowed }: { allowed: boolean }) {
  const on = useDemoMode();
  if (!allowed || !on) return null;
  return (
    <div
      role="status"
      data-testid="demo-banner"
      className="sticky top-0 z-50 bg-tangerine px-4 py-3 text-center text-lg font-extrabold tracking-wide text-white"
    >
      데모 모드 · 위치 확인을 건너뛰어요
    </div>
  );
}
