import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { CaptureFromQuery } from "./CaptureFromQuery";

export const metadata: Metadata = { title: "찍어서 채우기" };

// 찍어서 채우기 화면: /capture?id=돌하르방id
export default function CapturePage() {
  return (
    <section>
      <PageHeader title="찍어서 채우기" sub="돌하르방 앞에서 앱 카메라로 찍어주세요." />
      <Suspense fallback={<p className="text-label text-text-soft">불러오는 중이에요</p>}>
        <CaptureFromQuery />
      </Suspense>
    </section>
  );
}
