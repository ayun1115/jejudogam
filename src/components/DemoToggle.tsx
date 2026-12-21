"use client";

import { setDemoMode, useDemoMode } from "@/lib/demo";
import { Toggle } from "@/components/ui/Toggle";

/** 데모 위치 모드 켜기/끄기 스위치 */
export function DemoToggle() {
  const on = useDemoMode();
  return (
    <Toggle
      label="데모 위치 모드"
      description='제주에 없어도 체험할 수 있게 위치 확인을 건너뛰어요. 이때 채운 칸에는 "데모" 표시가 남아요.'
      checked={on}
      onChange={setDemoMode}
    />
  );
}
