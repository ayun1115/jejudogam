// 지도 설정을 한곳에 모았어요. 지도 제공처를 바꾸려면 여기만 고치면 돼요.
import type { LatLng } from "./geo";

/** 지도 그림을 주는 곳 (OpenFreeMap: 키와 가입이 필요 없어요) */
export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
export const MAP_CREDIT = "지도: OpenFreeMap © OpenMapTiles, 데이터 © OpenStreetMap 기여자";

/** 내 위치를 모를 때 처음 보여줄 곳: 제주시 도심 거리 (돌하르방 위치가 아니라 그냥 시작 화면이에요) */
export const START_CENTER: LatLng = { lat: 33.5125, lng: 126.5225 };

/** "제주 전체 보기" */
export const JEJU_CENTER: LatLng = { lat: 33.38, lng: 126.55 };
export const JEJU_ZOOM = 8.15;
export const JEJU_PITCH = 40;

/** 지도를 움직일 수 있는 범위. 이보다 멀리는 갈 수도, 축소할 수도 없어요. */
export const MAP_BOUNDS = { west: 125.6, south: 32.7, east: 127.5, north: 34.15 };
export const MAP_MIN_ZOOM = 7.8;

/** 지도에 보여줄 곳. 나머지(육지와 다른 섬)는 바다색으로 덮어요. [서, 남, 동, 북] */
export const JEJU_AREAS: [number, number, number, number][] = [
  [126.05, 32.95, 127.05, 33.65], // 제주 본섬, 우도, 비양도, 가파도, 마라도
  [126.2, 33.9, 126.45, 34.03], // 추자도
];

/** 제주 지도 안에 있는 위치인지 */
export function isInJeju(p: LatLng): boolean {
  const b = MAP_BOUNDS;
  return p.lng >= b.west && p.lng <= b.east && p.lat >= b.south && p.lat <= b.north;
}

/** 거리에서 볼 때: 확대 정도와 기울기(도). 기울기가 클수록 하늘이 많이 보여요. */
export const FOLLOW_ZOOM = 17;
export const FOLLOW_PITCH = 67;
export const MAX_PITCH = 75;

/** 거리에서 입체 하르방의 키(px)와, 입체로 보이기 시작하는 확대 정도 */
export const STATUE_PX = 58;
export const STATUE_MIN_ZOOM = 14;

/** 지도를 축소하면 표시도 작아져요: 제주 전체가 보일 때 0.36배, 동네가 보일 때 원래 크기 */
export function pinScale(zoom: number): number {
  const [far, near, min] = [9, 15, 0.36];
  const t = Math.min(1, Math.max(0, (zoom - far) / (near - far)));
  return min + (1 - min) * t;
}
/** 화면에서 이 거리(px)보다 가까운 표시는 숫자 하나로 묶어요. 동네까지 확대하면 묶지 않아요. */
export const GROUP_PX = 36;
export const GROUP_MAX_ZOOM = 14;

/** 표시가 이보다 작으면 "?" 글자는 읽을 수 없어서 숨겨요 */
export const PIN_LABEL_MIN_SCALE = 0.55;

/** 위치 오차가 이보다 크면(주로 컴퓨터) 대략적인 위치라고 알려줘요 */
export const ROUGH_ACCURACY_M = 100;

/** 이 시간(ms) 안에 지도가 안 뜨면 목록만 보여줘요 */
export const MAP_TIMEOUT_MS = 20_000;
