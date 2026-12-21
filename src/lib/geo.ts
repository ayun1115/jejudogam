// 위치(위도·경도) 계산 도구 모음.
// 브라우저와 서버 어디서나 쓸 수 있는 "순수 계산"만 있어요.

import {
  CAPTURE_RADIUS_M,
  REPORT_COORD_DECIMALS,
  REPORT_DUPLICATE_RADIUS_M,
} from "./constants";

export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** 올바른 좌표인지 확인 (숫자이고, 지구 위의 범위 안인지) */
export function isValidLatLng(p: Partial<LatLng> | null | undefined): p is LatLng {
  return (
    !!p &&
    typeof p.lat === "number" &&
    typeof p.lng === "number" &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat >= -90 &&
    p.lat <= 90 &&
    p.lng >= -180 &&
    p.lng <= 180
  );
}

/** 두 지점 사이의 거리(m). 지구를 둥근 공으로 보고 계산해요(하버사인 공식). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** 내 위치가 돌하르방에서 기준 거리 안인지 (수집 성공 여부) */
export function isWithinCaptureRadius(
  user: LatLng,
  target: LatLng,
  radiusM: number = CAPTURE_RADIUS_M,
): boolean {
  return distanceMeters(user, target) <= radiusM;
}

/** 시작점에서 방향(bearing, 라디안, 북쪽=0)으로 거리(m)만큼 간 지점 */
export function destinationPoint(start: LatLng, bearingRad: number, distanceM: number): LatLng {
  const d = distanceM / EARTH_RADIUS_M;
  const lat1 = toRad(start.lat);
  const lng1 = toRad(start.lng);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearingRad),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearingRad) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
    );
  return { lat: toDeg(lat2), lng: ((toDeg(lng2) + 540) % 360) - 180 };
}

/** "?" 원까지 남은 거리(m). 원 안에 있으면 0. */
export function distanceToCircleEdge(user: LatLng, center: LatLng, radiusM: number): number {
  return Math.max(0, distanceMeters(user, center) - radiusM);
}

/** 제보 좌표 반올림 (기본 소수점 4자리 ≈ 10m) */
export function roundCoord(value: number, decimals: number = REPORT_COORD_DECIMALS): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

export function roundLatLng(p: LatLng, decimals: number = REPORT_COORD_DECIMALS): LatLng {
  return { lat: roundCoord(p.lat, decimals), lng: roundCoord(p.lng, decimals) };
}

/** 제보 위치 근처(기본 30m)에 이미 있는 것들을 찾아요. 가까운 순으로 정렬. */
export function findNearbyDuplicates<T extends LatLng>(
  point: LatLng,
  candidates: readonly T[],
  radiusM: number = REPORT_DUPLICATE_RADIUS_M,
): Array<T & { distanceM: number }> {
  return candidates
    .map((c) => ({ ...c, distanceM: distanceMeters(point, c) }))
    .filter((c) => c.distanceM <= radiusM)
    .sort((a, b) => a.distanceM - b.distanceM);
}

/** 거리를 읽기 쉬운 글자로: 850m, 1.2km */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}
