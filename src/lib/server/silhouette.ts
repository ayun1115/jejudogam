// 특징이 있는 돌하르방에게 붙이는 전용 실루엣 — 서버에서만 이름을 확인해요.
// 화면에는 이름 대신 실루엣 종류만 보내서, 못 찾은 돌하르방의 이름은 새지 않아요.
import type { SilhouetteKind } from "../dex";

/** 이름에서 띄어쓰기와 문장부호를 뺀 뒤 비교해요. 예: "슉 슈슉 돌하르방" = "슉슈슉돌하르방" */
const RULES: { words: string[]; kind: SilhouetteKind }[] = [
  { words: ["슉슈슉", "난타하는돌하르방"], kind: "knives" },
  { words: ["북촌르방"], kind: "half-heart" },
  { words: ["야근하르방"], kind: "laptop" },
  { words: ["꼬르륵르방"], kind: "coral" },
  { words: ["썬구르방"], kind: "sunglasses" },
  { words: ["맥도나르방"], kind: "tray" },
  { words: ["마중르방"], kind: "goggles" },
  { words: ["트랜스포르방"], kind: "junk-giant" },
  { words: ["뻥뚫르방"], kind: "pierced" },
  { words: ["자유르방"], kind: "torch" },
  { words: ["명궁르방"], kind: "archer" },
  { words: ["첨벙르방"], kind: "diver" },
  { words: ["왕하르방"], kind: "giant" },
  { words: ["변신르방"], kind: "costume" },
  { words: ["따봉르방"], kind: "thumbs" },
  { words: ["창문눈르방"], kind: "window-eyes" },
  { words: ["버거르방"], kind: "burger-hat" },
  { words: ["엔젤르방"], kind: "wings" },
  { words: ["띵가르방"], kind: "guitar" },
  { words: ["입틀막르방"], kind: "shush" },
  { words: ["별다방르방"], kind: "crowd" },
  { words: ["멋쟁이르방"], kind: "fashion" },
  { words: ["대가족르방"], kind: "family" },
  { words: ["커피볶르방"], kind: "round-hat" },
  { words: ["메리하르방"], kind: "santa" },
  { words: ["일레븐르방"], kind: "eleven" },
  { words: ["꼬꼬마르방"], kind: "tiny" },
  { words: ["뜨개르방"], kind: "knit" },
  { words: ["찰칵하르방"], kind: "camera" },
  { words: ["뚜벅하르방"], kind: "walking" },
];

export function silhouetteOf(d: { name: string; official_name?: string | null }): SilhouetteKind | undefined {
  const names = [d.name, d.official_name ?? ""].map((n) => n.replace(/[\s\p{P}]/gu, ""));
  return RULES.find((r) => r.words.some((w) => names.some((n) => n.includes(w))))?.kind;
}
