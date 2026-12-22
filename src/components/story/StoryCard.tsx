"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Chip";
import { pickStory, STORY_CARD_MS, type Story } from "@/lib/stories";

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

/** 도감 위쪽의 하르방 이야기 카드. 시간이 지나면 저절로 다음 이야기로 넘어가요. */
export function StoryCard() {
  const [story, setStory] = useState<Story | null>(null);
  // 손가락이나 마우스를 올려 둔 동안에는 넘어가지 않아요 (천천히 읽는 사람을 위해)
  const held = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 랜덤은 화면이 뜬 뒤에만 고를 수 있어요
    setStory(nextStory());
    const timer = window.setInterval(() => {
      if (!held.current && !document.hidden) setStory(nextStory());
    }, STORY_CARD_MS);
    return () => window.clearInterval(timer);
  }, []);

  const hold = () => {
    held.current = true;
  };
  const release = () => {
    held.current = false;
  };

  return (
    <Card
      className="mb-6"
      role="region"
      aria-label="하르방 이야기"
      data-testid="story-card"
      onPointerEnter={hold}
      onPointerLeave={release}
      onPointerCancel={release}
    >
      <div className="flex h-6 items-center justify-between">
        <h2 className="text-label font-extrabold text-basalt">하르방 이야기</h2>
        {story && <Badge>{story.kind}</Badge>}
      </div>
      {/* 세 줄 높이로 고정: 이야기가 바뀌어도 아래 도감 칸이 움직이지 않아요 */}
      <p key={story?.id} className="mt-2 min-h-18 animate-fade-in break-keep text-body text-text">
        {story?.line}
      </p>
    </Card>
  );
}
