"use client";

import { useSearchParams } from "next/navigation";
import { StoryBook } from "@/components/story/StoryBook";

export function StoriesFromQuery() {
  const id = useSearchParams().get("id");
  return <StoryBook key={id} firstId={id} />;
}
