// 지도에서 서버와 화면이 주고받는 데이터 모양과 거리 계산
import { GROUP_MAX_ZOOM, GROUP_PX } from "./map-config";
import type { SilhouetteKind } from "./dex";
import type { DexHints } from "./hints";
import { distanceMeters, distanceToCircleEdge, type LatLng } from "./geo";

export type MapTarget = { hints?: DexHints } & (
  /** 못 찾은 곳: 일부러 넓은 구역만. 정확한 좌표와 이름은 없고, 실루엣과 특징 힌트만 알려줘요. */
  | { id: string; no: string; region: string; found: false; center: LatLng; radiusM: number; silhouette?: SilhouetteKind }
  | { id: string; no: string; region: string; found: true; center: LatLng; name: string; photoUrl: string | null }
);

/** 내 위치에서 남은 거리(m). 못 찾은 곳은 원 가장자리까지, 원 안이면 0. */
export function targetDistance(me: LatLng, t: MapTarget): number {
  return t.found ? distanceMeters(me, t.center) : distanceToCircleEdge(me, t.center, t.radiusM);
}

/** 내 위치를 알면 가까운 순, 모르면 번호 순 */
export function sortTargets(targets: readonly MapTarget[], me: LatLng | null) {
  const list = targets.map((t) => ({ target: t, distanceM: me ? targetDistance(me, t) : null }));
  return me ? list.sort((a, b) => a.distanceM! - b.distanceM!) : list;
}

/** 지도 확대 정도에 맞춘 화면 위 자리(px). 지도를 옮겨도 서로의 간격은 그대로예요. */
function toPixel(p: LatLng, zoom: number) {
  const size = 512 * 2 ** zoom;
  const rad = (p.lat * Math.PI) / 180;
  return {
    x: ((p.lng + 180) / 360) * size,
    y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * size,
  };
}

export type TargetGroup = { center: LatLng; targets: MapTarget[] };

/** 겹쳐 보일 만큼 가까운 표시끼리 묶어요 */
export function groupTargets(targets: readonly MapTarget[], zoom: number): TargetGroup[] {
  if (zoom >= GROUP_MAX_ZOOM) return targets.map((t) => ({ center: t.center, targets: [t] }));
  const groups = targets.map((t) => ({ ...toPixel(t.center, zoom), targets: [t] }));
  // 가까운 두 묶음을 합치면 가운데가 옮겨가서, 겹치는 짝이 없을 때까지 되풀이해요
  for (let i = 0; i < groups.length; i++) {
    const a = groups[i];
    const j = groups.findIndex((b, k) => k > i && Math.hypot(a.x - b.x, a.y - b.y) < GROUP_PX);
    if (j < 0) continue;
    const [b] = groups.splice(j, 1);
    const [na, nb] = [a.targets.length, b.targets.length];
    a.x = (a.x * na + b.x * nb) / (na + nb);
    a.y = (a.y * na + b.y * nb) / (na + nb);
    a.targets.push(...b.targets);
    i = -1;
  }
  return groups.map(({ targets: list }) => ({
    targets: list,
    center: {
      lat: list.reduce((sum, t) => sum + t.center.lat, 0) / list.length,
      lng: list.reduce((sum, t) => sum + t.center.lng, 0) / list.length,
    },
  }));
}
