import { describe, expect, it } from "vitest";
import { baseNameOf } from "@/lib/dex";
import { toDexDetail, toDexEntries, type CollectionRow, type DolRow } from "@/lib/server/dex";

// [예시] 시험용 가짜 데이터
const dol = (id: string, over: Partial<DolRow> = {}): DolRow => ({
  id,
  name: `비밀이름-${id}`,
  official_name: null,
  region: "예시",
  location_desc: "비밀위치",
  origin: "비밀유래",
  description: null,
  features: "비밀특징",
  source: "direct",
  source_detail: null,
  ...over,
});
const mine = (id: string, over: Partial<CollectionRow> = {}): CollectionRow => ({
  dolharubang_id: id,
  alias: null,
  photo_path: `u/${id}.jpg`,
  collected_at: "2026-12-22T00:00:00Z",
  is_demo: false,
  ...over,
});

describe("이름 고르기", () => {
  it("정식 명칭이 있으면 정식 명칭, 없으면 많이 불리는 이름", () => {
    expect(baseNameOf({ name: "통칭", official_name: "정식" })).toBe("정식");
    expect(baseNameOf({ name: "통칭", official_name: null })).toBe("통칭");
    expect(baseNameOf({ name: "통칭", official_name: " " })).toBe("통칭");
  });
});

describe("전용 실루엣", () => {
  it.each(["슉슈슉돌하르방", "[예시] 슉 슈슉 돌하르방", "난타하는 돌하르방"])("%s → 칼 든 실루엣, 이름은 새지 않아요", (name) => {
    const [entry] = toDexEntries([dol("A", { name })], [], new Map());
    expect(entry).toEqual({ id: "A", no: "001", region: "예시", found: false, silhouette: "knives" });
    expect(toDexDetail(dol("A", { name }), "001", null, null)).toEqual(entry);
  });
  it("찾은 뒤에는 실루엣이 사라져요", () => {
    const d = dol("A", { name: "슉슈슉돌하르방" });
    expect(toDexEntries([d], [mine("A")], new Map())[0]).not.toHaveProperty("silhouette");
    expect(toDexDetail(d, "001", mine("A"), null)).not.toHaveProperty("silhouette");
  });
});

describe("도감 목록", () => {
  it("못 찾은 칸에는 이름이 새지 않아요", () => {
    const out = toDexEntries([dol("A"), dol("B")], [mine("B")], new Map([["u/B.jpg", "https://x/B"]]));
    expect(out[0]).toEqual({ id: "A", no: "001", region: "예시", found: false });
    expect(out[1]).toMatchObject({ no: "002", found: true, name: "비밀이름-B", photoUrl: "https://x/B" });
  });
  it("별명이 있으면 별명을 보여줘요", () => {
    expect(toDexEntries([dol("A")], [mine("A", { alias: "별명" })], new Map())[0]).toMatchObject({
      name: "별명",
      photoUrl: null,
    });
  });
});

describe("상세 카드", () => {
  it("못 찾은 카드에는 번호와 지역만 있어요", () => {
    const out = toDexDetail(dol("A"), "001", null, null);
    expect(JSON.stringify(out)).not.toContain("비밀");
    expect(out).toEqual({ id: "A", no: "001", region: "예시", found: false });
  });
  it("별명을 붙여도 원래 이름이 남아요", () => {
    const out = toDexDetail(dol("A", { official_name: "정식" }), "001", mine("A", { alias: "별명" }), null);
    expect(out).toMatchObject({ alias: "별명", baseName: "정식", commonName: "비밀이름-A" });
  });
  it("출처를 알기 쉽게 적어요", () => {
    expect(toDexDetail(dol("A", { source: "report" }), "001", mine("A"), null)).toMatchObject({
      sourceText: "사용자 제보(승인됨)",
    });
    expect(toDexDetail(dol("A", { source_detail: "현장 조사" }), "001", mine("A"), null)).toMatchObject({
      sourceText: "직접 수집 · 현장 조사",
    });
  });
});
