import { describe, expect, it } from "vitest";
import { badgeStates, recentFinds, regionProgress } from "@/lib/achievements";
import type { DexEntry } from "@/lib/dex";

const hidden = (id: string, region: string) => ({ id, no: id, region, found: false, silhouette: undefined }) as unknown as DexEntry;
const found = (id: string, region: string, day = 1) =>
  ({ id, no: id, region, found: true, name: id, photoUrl: null, isDemo: false, collectedAt: `2026-12-0${day}T00:00:00Z` }) as DexEntry;
const earned = (entries: DexEntry[]) => badgeStates(entries).filter((b) => b.earned).map((b) => b.id);

describe("업적", () => {
  it("지역별로 찾은 수와 전체 수를 센다", () => {
    expect(regionProgress([found("1", "동부"), hidden("2", "동부"), hidden("3", "서부")])).toEqual([
      { region: "동부", found: 1, total: 2 },
      { region: "서부", found: 0, total: 1 },
    ]);
  });
  it("조건을 채운 배지만 받는다", () => {
    expect(earned([hidden("1", "동부")])).toEqual([]);
    expect(earned([found("1", "동부"), hidden("2", "서부")])).toEqual(["first", "region-동부"]);
    expect(earned([found("1", "동부"), found("2", "서부")])).toEqual(["first", "every-region", "all", "region-동부", "region-서부"]);
  });
  it("도감이 비어 있으면 완성으로 치지 않는다", () => expect(earned([])).toEqual([]));
  it("최근에 찾은 순서로 보여준다", () => {
    expect(recentFinds([found("1", "a", 1), found("2", "a", 3), found("3", "a", 2)], 2).map((e) => e.id)).toEqual(["2", "3"]);
  });
});
