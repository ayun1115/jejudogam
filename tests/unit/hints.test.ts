import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { badgeStates } from "@/lib/achievements";
import type { DexEntry } from "@/lib/dex";
import { toExport } from "@/lib/export-dex";
import { hintTexts } from "@/lib/hints";
import { decodeCsv, parseHints } from "@/lib/server/hints";
import { parseCsv } from "../../scripts/dol-csv.mjs";

const HEAD = "번호,이름(참고),지역(참고),난이도,동네명,대중교통,입문용,특징 힌트";

describe("힌트 파일", () => {
  it("채운 칸만 읽고 빈칸과 TODO는 건너뛴다", () => {
    const { hints, errors } = parseHints(`${HEAD}\nA,이름,북부,쉬움,예시읍,가능,o,예시 특징\nB,이름,북부,TODO,,,,\nC,이름,북부,,예시면,,,`);
    expect(errors).toEqual([]);
    expect([...hints]).toEqual([
      ["A", { difficulty: "쉬움", area: "예시읍", transit: "가능", beginner: true, feature: "예시 특징" }],
      ["C", { area: "예시면" }],
    ]);
    expect(hintTexts(hints.get("A"))).toEqual(["난이도 쉬움", "예시읍", "대중교통 가능"]);
    expect(hintTexts(hints.get("B"))).toEqual([]);
  });
  it("정해진 말이 아니면 쓰지 않고 알려준다", () => {
    const { hints, errors } = parseHints(`${HEAD}\nA,,,매우쉬움,,버스,네,`);
    expect(hints.size).toBe(0);
    expect(errors).toHaveLength(3);
  });
  it("엑셀이 저장한 EUC-KR 파일도 읽는다", () => {
    expect(decodeCsv(new Uint8Array([0xbd, 0xac, 0xbf, 0xf2]))).toBe("쉬움");
    expect(decodeCsv(new TextEncoder().encode("쉬움"))).toBe("쉬움");
  });
  it("data/hints.csv 는 도감 30개와 번호가 같고 틀린 값이 없다", () => {
    const text = decodeCsv(readFileSync("data/hints.csv"));
    expect(parseHints(text).errors).toEqual([]);
    const ids = (t: string) => (parseCsv(t) as string[][]).slice(1).map((r) => r[0]);
    const top30 = readFileSync("data/top30.csv", "utf8");
    expect(ids(text)).toEqual(ids(top30));
    // 특징 힌트는 30개 모두 있고, 그 돌하르방의 이름은 들어 있지 않아요
    const { hints } = parseHints(text);
    for (const [id, name] of (parseCsv(top30) as string[][]).slice(1)) {
      expect(hints.get(id)?.feature, id).toBeTruthy();
      expect(hints.get(id)!.feature).not.toContain(name);
    }
  });
});

describe("도감 내보내기", () => {
  it("찾은 것만 담고 사진 주소는 넣지 않는다", () => {
    const entries: DexEntry[] = [
      { id: "A", no: "001", region: "북부", found: true, name: "[예시]", photoUrl: "https://x/secret", isDemo: true, collectedAt: "2026-12-22T00:00:00Z" },
      { id: "B", no: "002", region: "북부", found: false },
    ];
    const out = toExport(entries, new Date("2026-12-22T01:00:00Z"));
    expect(out).toMatchObject({ total: 2, found: 1, collections: [{ id: "A", name: "[예시]", demo: true }] });
    expect(JSON.stringify(out)).not.toContain("secret");
  });
});

it("배지 10개는 그림이 모두 다르고 파일이 있다", () => {
  const entries = ["북부", "동부", "서부", "남부"].map((region, i): DexEntry => ({ id: `${i}`, no: `${i}`, region, found: false }));
  const badges = badgeStates(entries);
  expect(badges.map((b) => b.title)).toContain("남부 완성");
  expect(new Set(badges.map((b) => b.art)).size).toBe(10);
  for (const b of badges) expect(existsSync(`public/badges/${b.art}.svg`), b.art).toBe(true);
});
