// 지도 데이터 만들기 — 서버에서만 사용해요.
// 못 찾은 돌하르방은 흐린 원만 보내고, 정확한 좌표와 이름은 절대 넣지 않아요.
import { baseNameOf } from "../dex";
import { roundLatLng } from "../geo";
import type { MapTarget } from "../map-targets";
import { dexNo, type CollectionRow, type DolRow } from "./dex";
import { computeHintCircle } from "./hint";
import { silhouetteOf } from "./silhouette";

export type MapRow = Pick<DolRow, "id" | "name" | "official_name" | "region"> & { lat: number; lng: number };

export function toMapTargets(
  rows: readonly MapRow[],
  mine: readonly CollectionRow[],
  photoUrls: ReadonlyMap<string, string>,
  salt: string,
): MapTarget[] {
  const byId = new Map(mine.map((c) => [c.dolharubang_id, c]));
  return rows.map((d, i) => {
    const base = { id: d.id, no: dexNo(i), region: d.region };
    const c = byId.get(d.id);
    if (!c) {
      const hint = computeHintCircle(d.id, { lat: d.lat, lng: d.lng }, salt);
      const silhouette = silhouetteOf(d);
      return { ...base, found: false, center: roundLatLng(hint.center, 6), radiusM: hint.radiusM, ...(silhouette && { silhouette }) };
    }
    return {
      ...base,
      found: true,
      center: { lat: d.lat, lng: d.lng },
      name: c.alias ?? baseNameOf(d),
      photoUrl: (c.photo_path && photoUrls.get(c.photo_path)) || null,
    };
  });
}
