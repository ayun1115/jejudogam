"use client";

import { RotateCw } from "lucide-react";
import { StateView } from "@/components/StateView";
import { Button } from "@/components/ui/Button";

// 화면을 그리다 오류가 나면 보이는 화면
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <StateView
      kind="error"
      title="문제가 생겼어요"
      description="잠시 후 다시 시도해주세요. 계속되면 인터넷 연결을 확인해주세요."
      action={
        <Button onClick={reset} icon={<RotateCw aria-hidden size={18} strokeWidth={2.4} />}>
          다시 시도
        </Button>
      }
    />
  );
}
