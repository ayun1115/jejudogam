import { describe, expect, it } from "vitest";
import { pickStory, STORIES } from "@/lib/stories";

describe("하르방 이야기", () => {
  it("이야기마다 겹치지 않는 id와 출처가 있어요", () => {
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(STORIES.length);
    for (const s of STORIES) expect(s.sources.length, s.id).toBeGreaterThan(0);
  });
  it("방금 본 이야기는 바로 다시 나오지 않아요", () => {
    for (const s of STORIES)
      for (const r of [0, 0.25, 0.5, 0.75, 0.9999]) expect(pickStory(s.id, () => r).id).not.toBe(s.id);
  });
  it("모든 이야기가 나올 수 있어요", () => {
    const seen = STORIES.map((_, i) => pickStory(null, () => i / STORIES.length + 1e-9).id);
    expect(new Set(seen).size).toBe(STORIES.length);
  });
});
