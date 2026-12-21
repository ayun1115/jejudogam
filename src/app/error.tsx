"use client";

import { StateView } from "@/components/StateView";

// 화면을 그리다 오류가 나면 보이는 화면
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <StateView
      kind="error"
      title="문제가 생겼어요"
      description="잠시 후 다시 시도해주세요. 계속되면 인터넷 연결을 확인해주세요."
      action={
        <button
          type="button"
          onClick={reset}
          className="tap rounded-xl bg-basalt px-5 text-sm font-bold text-white"
        >
          다시 시도
        </button>
      }
    />
  );
}
