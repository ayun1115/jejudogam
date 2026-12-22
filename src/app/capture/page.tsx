import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { CaptureFromQuery } from "./CaptureFromQuery";

export const metadata: Metadata = { title: "돌하르방 찍기" };

// 촬영 화면
// - /capture : 지도에서 바로 찍기. 어떤 돌하르방인지는 GPS로 찾아요
// - /capture?id=돌하르방id : 카드에서 "사진 바꾸기"
export default function CapturePage() {
  return (
    <section>
      <PageHeader title="돌하르방 찍기" sub="화면에 꽉 차게 찍으면 도감 카드가 채워져요." />
      <Suspense fallback={<p className="text-label text-text-soft">불러오는 중이에요</p>}>
        <CaptureFromQuery />
      </Suspense>
    </section>
  );
}
