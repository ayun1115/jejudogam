"use client";

import { FlaskConical } from "lucide-react";
import { useEffect } from "react";
import { setDemoMode, useDemoMode } from "@/lib/demo";

/** 데모 모드일 때 모든 화면 맨 위에 보이는 띠. 여기서 바로 끌 수 있어요. */
export function DemoBanner({ allowed }: { allowed: boolean }) {
  const on = useDemoMode();
  // 데모를 막은 뒤에도 켜진 채로 남으면 도감을 채울 수 없어서 저절로 꺼요
  useEffect(() => {
    if (!allowed && on) setDemoMode(false);
  }, [allowed, on]);

  if (!allowed || !on) return null;
  return (
    <div data-testid="demo-banner" className="sticky top-0 z-50 flex items-center gap-2 bg-basalt pl-5 pr-2 text-ivory">
      <p role="status" className="flex flex-1 items-center gap-2 text-label">
        <FlaskConical aria-hidden size={18} strokeWidth={2.4} className="shrink-0" />
        <span>
          <b className="font-extrabold">데모 모드</b> · 위치 확인을 건너뛰어요
        </span>
      </p>
      <button type="button" onClick={() => setDemoMode(false)} aria-label="데모 모드 끄기" className="tap px-3 text-label font-extrabold underline underline-offset-4">
        끄기
      </button>
    </div>
  );
}
