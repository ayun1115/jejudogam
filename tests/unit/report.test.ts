import { describe, expect, it } from "vitest";
import { checkReportFix, checkReportText } from "@/lib/report";
import { cleanJpeg } from "@/lib/server/report-photo";

const base = { kind: "new" as const, name: "우리 동네 하르방", description: "", targetId: "" };

describe("제보 내용 검사", () => {
  it("새 제보는 이름이 있어야 한다", () => {
    expect(checkReportText(base).ok).toBe(true);
    expect(checkReportText({ ...base, name: "  " })).toMatchObject({ ok: false, field: "name" });
    expect(checkReportText({ ...base, name: "가".repeat(31) })).toMatchObject({ ok: false, field: "name" });
  });
  it("위치 고치기는 어느 돌하르방인지 있어야 한다", () => {
    expect(checkReportText({ ...base, kind: "correction" })).toMatchObject({ ok: false, field: "targetId" });
    expect(checkReportText({ ...base, kind: "correction", targetId: "JJ-001" })).toMatchObject({ ok: true, value: { name: "" } });
  });
  it("설명이 너무 길면 막는다", () => {
    expect(checkReportText({ ...base, description: "가".repeat(501) })).toMatchObject({ ok: false, field: "description" });
  });
});

describe("제보 위치 검사", () => {
  const jeju = { lat: 33.4, lng: 126.5, accuracyM: 10 };
  it("제주도 안이고 정확하면 통과", () => expect(checkReportFix(jeju)).toBeNull());
  it("제주도 밖, 부정확, 빈 값은 막는다", () => {
    expect(checkReportFix({ ...jeju, lat: 37.5, lng: 127 })).toContain("제주도");
    expect(checkReportFix({ ...jeju, accuracyM: 51 })).toContain("정확하지");
    expect(checkReportFix({ ...jeju, lat: NaN })).toContain("받지 못했어요");
  });
});

describe("cleanJpeg (사진 속 위치 정보 빼기)", () => {
  it("EXIF 칸은 빼고 그림은 그대로 둔다", () => {
    const start = [0xff, 0xd8];
    const exif = [0xff, 0xe1, 0, 5, 1, 2, 3];
    const table = [0xff, 0xdb, 0, 3, 9];
    const image = [0xff, 0xda, 0, 2, 7, 7, 0xff, 0xd9];
    expect([...cleanJpeg(new Uint8Array([...start, ...exif, ...table, ...image]))]).toEqual([...start, ...table, ...image]);
  });
});
