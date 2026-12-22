"use client";

import { useEffect, useState } from "react";
import { pickStory, type Story } from "@/lib/stories";

/** 기다리는 동안 보여주는 한 줄 이야기. 1초 넘게 걸릴 때만 나오고, 5초마다 바뀌어요. */
export function LoadingStory() {
  const [story, setStory] = useState<Story | null>(null);

  useEffect(() => {
    let next = 0;
    const show = () => {
      setStory((prev) => pickStory(prev?.id ?? null));
      next = window.setTimeout(show, 5000);
    };
    next = window.setTimeout(show, 1000);
    return () => window.clearTimeout(next);
  }, []);

  if (!story) return null;
  return (
    <p key={story.id} data-testid="loading-story" className="animate-fade-in break-keep text-label text-text">
      {story.line}
      {story.kind !== "기록" && <span className="text-text-soft"> ({story.kind})</span>}
    </p>
  );
}
