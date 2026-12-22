// 업적: 배지 목록과 계산. 배지를 바꾸고 싶으면 BADGES 만 고치면 돼요.
import type { DexEntry } from "./dex";

export type Badge = {
  id: string;
  title: string;
  desc: string;
  /** public/badges/ 에 있는 그림 이름 */
  art: string;
  /** count = 이만큼 찾기, all = 전부 찾기, every-region = 지역마다 하나씩 찾기 */
  rule: { type: "count"; n: number } | { type: "all" } | { type: "every-region" };
};

export const BADGES: Badge[] = [
  { id: "first", art: "first", title: "첫 만남", desc: "돌하르방 1개 찾기", rule: { type: "count", n: 1 } },
  { id: "five", art: "five", title: "동네 탐험가", desc: "돌하르방 5개 찾기", rule: { type: "count", n: 5 } },
  { id: "ten", art: "ten", title: "제주 탐험가", desc: "돌하르방 10개 찾기", rule: { type: "count", n: 10 } },
  { id: "twenty", art: "twenty", title: "하르방 박사", desc: "돌하르방 20개 찾기", rule: { type: "count", n: 20 } },
  { id: "every-region", art: "every-region", title: "제주 한 바퀴", desc: "모든 지역에서 1개씩 찾기", rule: { type: "every-region" } },
  { id: "all", art: "all", title: "도감 완성", desc: "모든 돌하르방 찾기", rule: { type: "all" } },
];

/** 지역 완성 배지의 그림: 북부 비행기, 동부 해돋이, 서부 풍차, 남부 감귤 */
const REGION_ART: Record<string, string> = { 북부: "region-north", 동부: "region-east", 서부: "region-west", 남부: "region-south" };

/** 지역 완성 배지의 이름과 설명 (지역은 데이터에 있는 만큼 자동으로 생겨요. 새 지역은 첫 만남 그림을 빌려 써요) */
const regionBadge = (region: string) => ({ id: `region-${region}`, art: REGION_ART[region] ?? "first", title: `${region} 완성`, desc: `${region} 돌하르방 모두 찾기` });

export type RegionProgress = { region: string; found: number; total: number };
export type BadgeState = { id: string; art: string; title: string; desc: string; now: number; goal: number; earned: boolean };

export function regionProgress(entries: readonly DexEntry[]): RegionProgress[] {
  const map = new Map<string, RegionProgress>();
  for (const e of entries) {
    const r = map.get(e.region) ?? { region: e.region, found: 0, total: 0 };
    r.total++;
    if (e.found) r.found++;
    map.set(e.region, r);
  }
  return [...map.values()];
}

export function badgeStates(entries: readonly DexEntry[]): BadgeState[] {
  const found = entries.filter((e) => e.found).length;
  const regions = regionProgress(entries);
  const state = (b: { id: string; art: string; title: string; desc: string }, now: number, goal: number): BadgeState => ({
    id: b.id,
    art: b.art,
    title: b.title,
    desc: b.desc,
    now: Math.min(now, goal),
    goal,
    earned: goal > 0 && now >= goal,
  });
  return [
    ...BADGES.map((b) => {
      if (b.rule.type === "count") return state(b, found, b.rule.n);
      if (b.rule.type === "all") return state(b, found, entries.length);
      return state(b, regions.filter((r) => r.found > 0).length, regions.length);
    }),
    ...regions.map((r) => state(regionBadge(r.region), r.found, r.total)),
  ];
}

/** 최근에 채운 순서 */
export function recentFinds(entries: readonly DexEntry[], limit: number) {
  return entries
    .filter((e) => e.found)
    .sort((a, b) => Date.parse(b.collectedAt) - Date.parse(a.collectedAt))
    .slice(0, limit);
}
