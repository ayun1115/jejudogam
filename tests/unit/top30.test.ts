import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toMapTargets, type MapRow } from "@/lib/server/map";
import { silhouetteOf } from "@/lib/server/silhouette";
import { checkRows, COLUMNS, parseCsv } from "../../scripts/dol-csv.mjs";

const csv = (rows: string[]) => ["id,name,region,lat,lng", ...rows].join("\n");
const ok = "A,이름,북부,33.5,126.5";

describe("CSV 검사", () => {
  it("따옴표 안의 쉼표와 줄바꿈을 한 칸으로 읽어요", () => {
    expect(parseCsv('a,"b, ""c""\nd"\r\n')).toEqual([["a", 'b, "c"\nd']]);
  });
  it.each([
    ["제주도 밖 좌표", [ok, "B,이름,북부,126.5,33.5"], "제주도 밖"],
    ["겹친 번호", [ok, ok], "겹쳐요"],
    ["빈 이름", ["A,,북부,33.5,126.5"], '"name"가 비어'],
    ["모자란 칸", ["A,이름,북부,33.5"], "칸 수가"],
    ["빈 좌표", ["A,이름,북부,,"], '"lat"가 비어'],
    ["빈 파일", [], "한 줄도 없어요"],
  ])("%s → 고칠 곳을 알려줘요", (_, rows, message) => {
    expect(checkRows(csv(rows)).errors.join()).toContain(message);
  });
  it("메모 칸은 데이터베이스에 넣지 않아요", () => {
    const { rows, errors } = checkRows("id,name,region,lat,lng,memo_url\nA,이름,북부,33.5,126.5,주소");
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ id: "A", name: "이름", region: "북부", lat: 33.5, lng: 126.5 }]);
  });
});

describe("TOP 30 데이터", () => {
  const { rows, errors } = checkRows(readFileSync("data/top30.csv", "utf8"));
  it("30개 모두 검사를 통과해요", () => {
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(30);
    expect(Object.keys(rows[0]).every((k) => COLUMNS.includes(k))).toBe(true);
  });
  it("못 찾은 30곳의 이름과 정확한 좌표는 지도에 새지 않아요", () => {
    const targets = toMapTargets(rows as unknown as MapRow[], [], new Map(), "시험용");
    const sent = JSON.stringify(targets);
    for (const r of rows) expect(sent).not.toContain(String(r.name));
    targets.forEach((t, i) => expect(t).toMatchObject({ found: false, silhouette: silhouetteOf({ name: String(rows[i].name) }) }));
    targets.forEach((t, i) => expect(t.center).not.toEqual({ lat: rows[i].lat, lng: rows[i].lng }));
  });
  it("30개 모두 서로 다른 전용 실루엣과 그림 파일이 있어요", () => {
    const kinds = rows.map((r) => silhouetteOf({ name: String(r.name) }));
    expect(new Set(kinds).size).toBe(30);
    for (const k of kinds) expect(existsSync(`public/silhouettes/${k}.svg`), String(k)).toBe(true);
  });
});
