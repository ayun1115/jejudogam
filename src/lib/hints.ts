// 미리 알려주는 힌트. 값은 data/hints.csv 에 직접 채워요. 비어 있으면 화면에 나오지 않아요.
export const DIFFICULTIES = ["쉬움", "보통", "어려움"] as const;
export const TRANSITS = ["가능", "어려움"] as const;

export type DexHints = {
  difficulty?: (typeof DIFFICULTIES)[number];
  /** 동네명 (예: 구좌읍) */
  area?: string;
  /** 대중교통으로 갈 수 있는지 */
  transit?: (typeof TRANSITS)[number];
  /** 처음 도전하기 좋은 곳 */
  beginner?: true;
  /** 찾기 전에 보여주는 특징. 이름과 장소 이름은 적지 않아요. */
  feature?: string;
};

/** 화면에 보여줄 짧은 말들. 채운 값만 나와요. */
export function hintTexts(h: DexHints | undefined): string[] {
  if (!h) return [];
  return [h.difficulty && `난이도 ${h.difficulty}`, h.area, h.transit && `대중교통 ${h.transit}`].filter((t): t is string => Boolean(t));
}
