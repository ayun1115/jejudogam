// "?" 원 계산 — 서버에서만 사용해요.
// 실제 좌표 + 비밀 값(HINT_SALT)으로 원의 중심과 반지름을 정해요.
// 같은 돌하르방은 항상 같은 원이 나오고(새로고침해도 그대로),
// 비밀 값을 모르면 원에서 실제 위치를 거꾸로 알아낼 수 없어요.

import { createHmac } from "node:crypto";
import {
  HINT_MAX_OFFSET_RATIO,
  HINT_RADIUS_MAX_M,
  HINT_RADIUS_MIN_M,
} from "../constants";
import { destinationPoint, type LatLng } from "../geo";

export type HintCircle = { center: LatLng; radiusM: number };

/** 비밀 값과 이름표로 0 이상 1 미만의 숫자를 만들어요(항상 같은 결과). */
function unitFromHmac(salt: string, label: string): number {
  const digest = createHmac("sha256", salt).update(label).digest();
  return digest.readUInt32BE(0) / 2 ** 32;
}

export function computeHintCircle(id: string, actual: LatLng, salt: string): HintCircle {
  if (!salt) throw new Error("HINT_SALT가 비어 있어요.");
  const uRadius = unitFromHmac(salt, `${id}:radius`);
  const uBearing = unitFromHmac(salt, `${id}:bearing`);
  const uDistance = unitFromHmac(salt, `${id}:distance`);

  const radiusM = HINT_RADIUS_MIN_M + uRadius * (HINT_RADIUS_MAX_M - HINT_RADIUS_MIN_M);
  // 중심을 옮기는 거리는 반지름보다 작게 → 실제 위치는 항상 원 안
  const offsetM = uDistance * radiusM * HINT_MAX_OFFSET_RATIO;
  const center = destinationPoint(actual, uBearing * 2 * Math.PI, offsetM);

  return { center, radiusM: Math.round(radiusM) };
}
