import { Suspense } from "react";
import type { Metadata } from "next";
import { BackLink } from "@/components/BackLink";
import { PageHeader } from "@/components/PageHeader";
import { SourceNote } from "@/components/SourceNote";
import { StoryBook } from "@/components/story/StoryBook";
import { StoriesFromQuery } from "./StoriesFromQuery";

export const metadata: Metadata = { title: "하르방 이야기" };

// 이야기 모음 화면: /stories?id=맨 위에 펼칠 이야기
export default function StoriesPage() {
  return (
    <section>
      <BackLink />
      <PageHeader title="하르방 이야기" sub="기록으로 남은 이야기와 전해지는 이야기를 모았어요." />
      <Suspense fallback={<StoryBook firstId={null} />}>
        <StoriesFromQuery />
      </Suspense>
      <SourceNote />
    </section>
  );
}
