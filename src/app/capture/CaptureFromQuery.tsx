"use client";

import { useSearchParams } from "next/navigation";
import { CameraCapture } from "@/components/capture/CameraCapture";
import { StateView } from "@/components/StateView";

export function CaptureFromQuery() {
  const id = useSearchParams().get("id");
  if (!id) {
    return (
      <StateView
        kind="empty"
        title="어떤 돌하르방을 찍을지 골라주세요"
        description="지도나 도감에서 ? 칸을 누르면 여기로 와요."
      />
    );
  }
  return <CameraCapture key={id} dolharubangId={id} label="돌하르방이 화면에 꽉 차게 찍어주세요" />;
}
