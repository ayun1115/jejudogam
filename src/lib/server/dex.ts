// 도감 데이터 만들기 — 서버에서만 사용해요.
// 못 찾은 돌하르방의 이름·설명·위치가 새어 나가지 않도록, 화면에 보낼 것만 골라 담아요.
import { baseNameOf, type DexDetail, type DexEntry } from "../dex";
import { silhouetteOf } from "./silhouette";

export type DolRow = {
  id: string;
  name: string;
  official_name: string | null;
  region: string;
  location_desc: string | null;
  origin: string | null;
  description: string | null;
  features: string | null;
  source: string;
  source_detail: string | null;
};

export type CollectionRow = {
  dolharubang_id: string;
  alias: string | null;
  photo_path: string | null;
  collected_at: string;
  is_demo: boolean;
};

/** 상세 카드에 필요한 칸 (좌표는 일부러 읽지 않아요) */
export const DETAIL_COLUMNS =
  "id, name, official_name, region, location_desc, origin, description, features, source, source_detail";

/** 도감 번호: id 순서대로 001, 002 … */
export function dexNo(index: number): string {
  return String(index + 1).padStart(3, "0");
}

/** 못 찾은 돌하르방: 특징이 있는 경우에만 실루엣 종류를 덧붙여요 */
function hidden<T extends object>(base: T, d: Pick<DolRow, "name" | "official_name">) {
  const silhouette = silhouetteOf(d);
  return { ...base, found: false as const, ...(silhouette && { silhouette }) };
}

export function toDexEntries(
  rows: ReadonlyArray<Pick<DolRow, "id" | "name" | "official_name" | "region">>,
  mine: readonly CollectionRow[],
  photoUrls: ReadonlyMap<string, string>,
): DexEntry[] {
  const byId = new Map(mine.map((c) => [c.dolharubang_id, c]));
  return rows.map((d, i) => {
    const base = { id: d.id, no: dexNo(i), region: d.region };
    const c = byId.get(d.id);
    if (!c) return hidden(base, d);
    return {
      ...base,
      found: true,
      name: c.alias ?? baseNameOf(d),
      photoUrl: (c.photo_path && photoUrls.get(c.photo_path)) || null,
      isDemo: c.is_demo,
      collectedAt: c.collected_at,
    };
  });
}

export function toDexDetail(
  d: DolRow,
  no: string,
  c: CollectionRow | null,
  photoUrl: string | null,
): DexDetail {
  const base = { id: d.id, no, region: d.region };
  if (!c) return hidden(base, d);
  const sourceLabel = d.source === "report" ? "사용자 제보(승인됨)" : "직접 수집";
  return {
    ...base,
    found: true,
    baseName: baseNameOf(d),
    commonName: d.name,
    officialName: d.official_name?.trim() || null,
    alias: c.alias,
    photoUrl,
    locationDesc: d.location_desc,
    origin: d.origin,
    description: d.description,
    features: d.features,
    collectedAt: c.collected_at,
    sourceText: d.source_detail ? `${sourceLabel} · ${d.source_detail}` : sourceLabel,
    isDemo: c.is_demo,
  };
}
