// 휴대폰이 보는 방향 계산 (북쪽 0, 동쪽 90)

export type OrientationLike = { alpha: number | null; absolute?: boolean; webkitCompassHeading?: number };

const norm = (deg: number) => ((deg % 360) + 360) % 360;

/** 센서 값을 나침반 방향으로 바꿔요. 북쪽 기준이 아닌 값이면 null. */
export function headingFrom(e: OrientationLike, screenAngle = 0): number | null {
  // 아이폰은 나침반 값을 따로 줘요
  if (typeof e.webkitCompassHeading === "number" && e.webkitCompassHeading >= 0) {
    return norm(e.webkitCompassHeading + screenAngle);
  }
  if (e.absolute && typeof e.alpha === "number") return norm(360 - e.alpha + screenAngle);
  return null;
}

/** from 에서 to 로 가는 가장 짧은 회전 (-180 ~ 180). 359도에서 1도로 갈 때 한 바퀴 돌지 않게 해요. */
export function shortestTurn(from: number, to: number): number {
  return norm(to - from + 180) - 180;
}
