"use client";

import Link from "next/link";
import { ChevronRight, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Chip";
import { pickStory, type Story } from "@/lib/stories";

const LAST_KEY = "jejudogam.lastStory";

function nextStory(): Story {
  // 저장 공간을 못 쓰는 브라우저에서도 이야기는 나오게 해요
  let last: string | null = null;
  try {
    last = window.localStorage.getItem(LAST_KEY);
  } catch {}
  const story = pickStory(last);
  try {
    window.localStorage.setItem(LAST_KEY, story.id);
  } catch {}
  return story;
}

const LINK = "tap inline-flex items-center gap-1 text-label font-bold text-basalt";

/** 도감 위쪽의 하르방 이야기 카드. 도감을 열 때마다 랜덤으로 바뀌어요. */
export function StoryCard() {
  const [story, setStory] = useState<Story | null>(null);

  // 다른 화면에서 도감으로 돌아올 때도 다시 실행돼서 새 이야기가 나와요
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 랜덤은 화면이 뜬 뒤에만 고를 수 있어요
    setStory(nextStory());
  }, []);

  return (
    <Card className="mb-6 pb-2!" role="region" aria-label="하르방 이야기" data-testid="story-card">
      <div className="flex h-6 items-center justify-between">
        <h2 className="text-label font-extrabold text-basalt">하르방 이야기</h2>
        {story && <Badge>{story.kind}</Badge>}
      </div>
      {/* 세 줄 높이로 고정: 이야기가 바뀌어도 아래 도감 칸이 움직이지 않아요 */}
      <p aria-live="polite" className="mt-2 min-h-18 break-keep text-body text-text">
        {story?.line}
      </p>
      <div className="mt-1 flex items-center justify-between">
        <button type="button" onClick={() => setStory(nextStory())} className={LINK}>
          <RotateCw aria-hidden size={16} strokeWidth={2.4} />
          다른 이야기
        </button>
        <Link
          href={story ? `/stories?id=${story.id}` : "/stories"}
          aria-label="하르방 이야기 더보기"
          className={`${LINK} justify-end`}
        >
          더보기
          <ChevronRight aria-hidden size={18} strokeWidth={2.4} />
        </Link>
      </div>
    </Card>
  );
}
