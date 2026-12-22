// 특징이 있는 돌하르방에게 붙이는 전용 실루엣 — 서버에서만 이름을 확인해요.
// 화면에는 이름 대신 실루엣 종류만 보내서, 못 찾은 돌하르방의 이름은 새지 않아요.
import type { SilhouetteKind } from "../dex";

/** 이름에서 띄어쓰기와 문장부호를 뺀 뒤 비교해요. 예: "슉 슈슉 돌하르방" = "슉슈슉돌하르방" */
const RULES: { words: string[]; kind: SilhouetteKind }[] = [{ words: ["슉슈슉", "난타하는돌하르방"], kind: "knives" }];

export function silhouetteOf(d: { name: string; official_name?: string | null }): SilhouetteKind | undefined {
  const names = [d.name, d.official_name ?? ""].map((n) => n.replace(/[\s\p{P}]/gu, ""));
  return RULES.find((r) => r.words.some((w) => names.some((n) => n.includes(w))))?.kind;
}
