import { describe, expect, it } from "vitest";
import { destinationPoint, distanceMeters } from "@/lib/geo";
import { headingFrom, shortestTurn } from "@/lib/heading";
import { pinScale } from "@/lib/map-config";
import { groupTargets, sortTargets, targetDistance, type MapTarget } from "@/lib/map-targets";
import { buildMesh } from "@/components/map/statues";
import { toMapTargets, type MapRow } from "@/lib/server/map";

// [예시] 바다 위 좌표
const row = (id: string, lat: number): MapRow => ({
  id, name: `비밀이름-${id}`, official_name: null, region: "예시", lat, lng: 126.4,
});

describe("지도 데이터", () => {
  const rows = [row("A", 33.05123456), row("B", 33.06)];
  const mine = [{ dolharubang_id: "B", alias: null, photo_path: "p", collected_at: "", is_demo: false }];
  const out = toMapTargets(rows, mine, new Map([["p", "https://x/p"]]), "salt");

  it("못 찾은 곳은 정확한 좌표와 이름이 새지 않아요", () => {
    const text = JSON.stringify(out[0]);
    expect(text).not.toContain("비밀");
    expect(text).not.toContain("33.05123456");
    expect(Object.keys(out[0]).sort()).toEqual(["center", "found", "id", "no", "radiusM", "region"]);
  });
  it("진짜 위치는 항상 ? 원 안에 있어요", () => {
    const t = out[0];
    if (t.found) throw new Error();
    expect(distanceMeters(t.center, rows[0])).toBeLessThan(t.radiusM);
  });
  it("찾은 곳은 정확한 위치와 사진을 보내요", () => {
    expect(out[1]).toMatchObject({ found: true, center: { lat: 33.06, lng: 126.4 }, photoUrl: "https://x/p" });
  });
});

describe("거리와 순서", () => {
  const me = { lat: 33.05, lng: 126.4 };
  const t = (id: string, m: number): MapTarget => ({
    id, no: id, region: "예시", found: false, center: destinationPoint(me, 0, m), radiusM: 80,
  });
  it("원 안이면 0, 밖이면 가장자리까지", () => {
    expect(targetDistance(me, t("a", 50))).toBe(0);
    expect(Math.round(targetDistance(me, t("a", 200)))).toBe(120);
  });
  it("위치를 알면 가까운 순, 모르면 번호 순", () => {
    const list = [t("1", 900), t("2", 200)];
    expect(sortTargets(list, me).map((x) => x.target.id)).toEqual(["2", "1"]);
    expect(sortTargets(list, null).map((x) => x.target.id)).toEqual(["1", "2"]);
  });
});

describe("표시 크기", () => {
  it("축소하면 작아지고, 너무 작거나 커지지는 않아요", () => {
    expect(pinScale(5)).toBe(pinScale(8.3));
    expect(pinScale(8.3)).toBeLessThan(0.4);
    expect(pinScale(12)).toBeGreaterThan(pinScale(10));
    expect(pinScale(16.5)).toBe(1);
  });
});

describe("가까운 표시 묶기", () => {
  const at = (id: string, m: number): MapTarget => ({
    id, no: id, region: "예시", found: false, center: destinationPoint({ lat: 33.05, lng: 126.4 }, 0, m), radiusM: 80,
  });
  const list = [at("1", 0), at("2", 300), at("3", 30_000)];
  it("축소하면 가까운 것끼리 묶이고, 빠지는 것이 없어요", () => {
    const groups = groupTargets(list, 8.3).map((g) => g.targets.map((t) => t.id));
    expect(groups).toEqual([["1", "2"], ["3"]]);
  });
  it("묶은 숫자끼리도 겹치지 않고, 수십 개도 빠지지 않아요", () => {
    const many = Array.from({ length: 45 }, (_, i) => at(String(i), i * 137));
    for (const zoom of [8, 9.5, 11, 12.5, 13.9]) {
      const groups = groupTargets(many, zoom);
      expect(groups.flatMap((g) => g.targets)).toHaveLength(45);
      const metersPerPx = (40_075_017 * Math.cos((33.05 * Math.PI) / 180)) / (512 * 2 ** zoom);
      groups.forEach((a, i) =>
        groups.slice(i + 1).forEach((b) => expect(distanceMeters(a.center, b.center) / metersPerPx).toBeGreaterThan(34)),
      );
    }
  });
  it("동네까지 확대하면 하나씩 보여요", () => {
    expect(groupTargets(list, 15)).toHaveLength(3);
  });
});

describe("입체 하르방", () => {
  it("모양에 빠진 점이 없고, 발은 땅에 닿고 키는 1이에요", () => {
    const { vertices, indices } = buildMesh();
    expect(vertices.every(Number.isFinite)).toBe(true);
    expect(Math.max(...indices)).toBeLessThan(vertices.length / 7);
    const heights = Array.from(vertices).filter((_, i) => i % 7 === 2);
    expect(Math.min(...heights)).toBeCloseTo(0, 1);
    expect(Math.max(...heights)).toBeCloseTo(1, 1);
  });
});

describe("보는 방향", () => {
  it("아이폰 나침반 값", () => {
    expect(headingFrom({ alpha: 10, webkitCompassHeading: 90 })).toBe(90);
    expect(headingFrom({ alpha: 10, webkitCompassHeading: 350 }, 90)).toBe(80);
  });
  it("안드로이드는 북쪽 기준 값일 때만", () => {
    expect(headingFrom({ alpha: 270, absolute: true })).toBe(90);
    expect(headingFrom({ alpha: 270, absolute: false })).toBeNull();
    expect(headingFrom({ alpha: null, absolute: true })).toBeNull();
  });
  it("가까운 쪽으로 돌아요", () => {
    expect(shortestTurn(359, 1)).toBe(2);
    expect(shortestTurn(1, 359)).toBe(-2);
    expect(shortestTurn(10, 100)).toBe(90);
  });
});
