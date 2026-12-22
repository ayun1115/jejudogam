// data/hints.csv 읽기 — 서버에서만 사용해요. 이 파일에는 이름도 있어서 화면에는 힌트만 골라 보내요.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsv } from "../../../scripts/dol-csv.mjs";
import { DIFFICULTIES, TRANSITS, type DexHints } from "../hints";

const HEAD = { id: "번호", difficulty: "난이도", area: "동네명", transit: "대중교통", beginner: "입문용", feature: "특징 힌트" } as const;

/** 빈칸과 TODO는 건너뛰고, 정해진 말이 아닌 값은 errors 에 담아 알려줘요 */
export function parseHints(text: string): { hints: Map<string, DexHints>; errors: string[] } {
  const [head = [], ...lines] = parseCsv(text) as string[][];
  const names = head.map((h) => h.trim());
  const errors: string[] = Object.values(HEAD).filter((h) => !names.includes(h)).map((h) => `첫 줄에 "${h}" 칸이 없어요.`);
  const hints = new Map<string, DexHints>();
  if (errors.length) return { hints, errors };

  for (const cells of lines) {
    const cell = (key: keyof typeof HEAD) => {
      const v = cells[names.indexOf(HEAD[key])]?.trim() ?? "";
      return /^todo$/i.test(v) ? "" : v;
    };
    const id = cell("id");
    const pick = <T extends string>(key: "difficulty" | "transit", allowed: readonly T[]) => {
      const v = cell(key);
      if (v && !allowed.includes(v as T)) errors.push(`${id}: ${HEAD[key]}은(는) ${allowed.join(", ")} 중 하나로 적어주세요. ("${v}")`);
      return allowed.find((a) => a === v);
    };
    const difficulty = pick("difficulty", DIFFICULTIES);
    const transit = pick("transit", TRANSITS);
    const area = cell("area");
    const feature = cell("feature");
    const beginner = cell("beginner").toUpperCase();
    if (beginner && beginner !== "O") errors.push(`${id}: 입문용은 O 또는 빈칸으로 적어주세요. ("${beginner}")`);
    const h: DexHints = {
      ...(difficulty && { difficulty }),
      ...(area && { area }),
      ...(transit && { transit }),
      ...(beginner === "O" && { beginner: true as const }),
      ...(feature && { feature }),
    };
    if (id && Object.keys(h).length) hints.set(id, h);
  }
  return { hints, errors };
}

/** 엑셀에서 그냥 "CSV"로 저장하면 글자 방식(EUC-KR)이 달라서, 두 방식을 모두 읽어요 */
export function decodeCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("euc-kr").decode(bytes);
  }
}

let cache: Map<string, DexHints> | null = null;

/** 힌트를 읽지 못해도 도감은 그대로 보여줘요 */
export function getHints(): ReadonlyMap<string, DexHints> {
  if (cache) return cache;
  try {
    cache = parseHints(decodeCsv(readFileSync(join(process.cwd(), "data", "hints.csv")))).hints;
  } catch (e) {
    console.error("data/hints.csv 를 읽지 못했어요", e);
    cache = new Map();
  }
  return cache;
}
