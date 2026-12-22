import { Suspense } from "react";
import type { Metadata } from "next";
import { SourceNote } from "@/components/SourceNote";
import { StateView } from "@/components/StateView";
import { CardFromQuery } from "./CardFromQuery";

export const metadata: Metadata = { title: "도감 카드" };

// 상세 카드 화면: /card?id=돌하르방id
export default function CardPage() {
  return (
    <section>
      <Suspense fallback={<StateView kind="loading" title="카드를 불러오는 중이에요" />}>
        <CardFromQuery />
      </Suspense>
      <SourceNote />
    </section>
  );
}
