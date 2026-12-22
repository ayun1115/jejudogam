// 도감에서 서버와 화면이 주고받는 데이터 모양
import type { DexHints } from "./hints";

/** 특징이 보이는 전용 실루엣. 그림은 public/silhouettes/ 에 같은 이름으로 있어요. */
export type SilhouetteKind =
  | "knives"
  | "half-heart"
  | "laptop"
  | "coral"
  | "sunglasses"
  | "tray"
  | "goggles"
  | "junk-giant"
  | "pierced"
  | "torch"
  | "archer"
  | "diver"
  | "giant"
  | "costume"
  | "thumbs"
  | "window-eyes"
  | "burger-hat"
  | "wings"
  | "guitar"
  | "shush"
  | "crowd"
  | "fashion"
  | "family"
  | "round-hat"
  | "santa"
  | "eleven"
  | "tiny"
  | "knit"
  | "camera"
  | "walking";

/** 도감 한 칸. 못 찾은 칸에는 이름·사진이 아예 없어요. */
export type DexEntry = { hints?: DexHints } & (
  | { id: string; no: string; region: string; found: false; silhouette?: SilhouetteKind }
  | { id: string; no: string; region: string; found: true; name: string; photoUrl: string | null; isDemo: boolean; collectedAt: string }
);

/** 상세 카드. 못 찾은 돌하르방은 번호와 지역(특징이 있으면 실루엣)만 알려줘요. */
export type DexDetail = { hints?: DexHints } & (
  | { id: string; no: string; region: string; found: false; silhouette?: SilhouetteKind }
  | {
      id: string;
      no: string;
      region: string;
      found: true;
      /** 원래 이름: 정식 명칭, 없으면 많이 불리는 이름 */
      baseName: string;
      commonName: string;
      officialName: string | null;
      alias: string | null;
      photoUrl: string | null;
      locationDesc: string | null;
      description: string | null;
      features: string | null;
      collectedAt: string;
      sourceText: string;
      isDemo: boolean;
    }
);

/** 정식 명칭이 없으면 사람들이 많이 부르는 이름을 보여줘요 */
export function baseNameOf(row: { name: string; official_name?: string | null }): string {
  return row.official_name?.trim() || row.name;
}
