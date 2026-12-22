import { describe, expect, it } from "vitest";
import { planMerge, type MergeRow } from "@/lib/server/account";

const row = (id: number, did: string, day: number): MergeRow => ({
  id,
  dolharubang_id: did,
  collected_at: `2026-12-${String(day).padStart(2, "0")}T00:00:00Z`,
  photo_path: `u/${id}.jpg`,
});

describe("planMerge (도감 합치기)", () => {
  it("계정에 없는 돌하르방은 옮긴다", () => {
    const from = [row(1, "A", 1)];
    expect(planMerge(from, [row(2, "B", 1)])).toEqual({ move: from, drop: [] });
  });
  it("둘 다 있으면 먼저 채운 기록을 남긴다", () => {
    const early = row(1, "A", 1);
    const late = row(2, "A", 5);
    expect(planMerge([early], [late])).toEqual({ move: [early], drop: [late] });
    expect(planMerge([late], [early])).toEqual({ move: [], drop: [late] });
  });
});
