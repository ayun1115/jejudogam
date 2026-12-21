"use client";

import { setDemoMode, useDemoMode } from "@/lib/demo";

/** 데모 위치 모드 켜기/끄기 스위치 */
export function DemoToggle() {
  const on = useDemoMode();
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4">
      <div>
        <p className="font-bold" id="demo-label">
          데모 위치 모드
        </p>
        <p className="mt-1 text-sm text-stone-600">
          제주에 없어도 체험할 수 있게 위치 확인을 건너뛰어요. 이때 채운 칸에는 &quot;데모&quot;
          도장이 남아요.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby="demo-label"
        onClick={() => setDemoMode(!on)}
        className={`tap relative h-11 w-20 shrink-0 rounded-full transition-colors ${
          on ? "bg-tangerine" : "bg-stone-300"
        }`}
      >
        <span
          className={`absolute top-1 h-9 w-9 rounded-full bg-white shadow transition-all ${
            on ? "left-10" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}
