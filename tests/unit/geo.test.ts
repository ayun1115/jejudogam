import { describe, expect, it } from "vitest";
import {
  destinationPoint,
  distanceMeters,
  distanceToCircleEdge,
  findNearbyDuplicates,
  formatDistance,
  isValidLatLng,
  isWithinCaptureRadius,
  roundCoord,
  roundLatLng,
} from "@/lib/geo";
import { CAPTURE_RADIUS_M } from "@/lib/constants";

// [예시] 테스트용 기준점: 제주 남쪽 바다 위 (실제 장소 아님)
const SEA = { lat: 33.0, lng: 126.5 };

describe("distanceMeters (거리 계산)", () => {
  it("같은 지점은 0m", () => {
    expect(distanceMeters(SEA, SEA)).toBe(0);
  });

  it("위도 0.001도는 약 111m", () => {
    const d = distanceMeters(SEA, { lat: 33.001, lng: 126.5 });
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(112.5);
  });

  it("방향을 바꿔도 거리는 같다", () => {
    const b = { lat: 33.01, lng: 126.52 };
    expect(distanceMeters(SEA, b)).toBeCloseTo(distanceMeters(b, SEA), 6);
  });
});

describe("isWithinCaptureRadius (근접 판정)", () => {
  it(`기준(${CAPTURE_RADIUS_M}m) 바로 안쪽은 성공`, () => {
    const near = destinationPoint(SEA, 0, CAPTURE_RADIUS_M - 1);
    expect(isWithinCaptureRadius(near, SEA)).toBe(true);
  });

  it("기준 바로 바깥은 실패", () => {
    const far = destinationPoint(SEA, Math.PI / 2, CAPTURE_RADIUS_M + 1);
    expect(isWithinCaptureRadius(far, SEA)).toBe(false);
  });

  it("기준 거리를 바꿔 쓸 수 있다", () => {
    const p = destinationPoint(SEA, 0, 80);
    expect(isWithinCaptureRadius(p, SEA, 100)).toBe(true);
    expect(isWithinCaptureRadius(p, SEA, 50)).toBe(false);
  });
});

describe("destinationPoint", () => {
  it("간 거리만큼 떨어진 곳이 나온다", () => {
    for (const bearing of [0, 1, 2, 3, 4, 5, 6]) {
      const p = destinationPoint(SEA, bearing, 75);
      expect(distanceMeters(SEA, p)).toBeCloseTo(75, 3);
    }
  });
});

describe("distanceToCircleEdge (가까운 ? 까지 거리)", () => {
  it("원 안이면 0", () => {
    expect(distanceToCircleEdge(SEA, SEA, 60)).toBe(0);
  });

  it("원 밖이면 가장자리까지 거리", () => {
    const user = destinationPoint(SEA, 0, 500);
    expect(distanceToCircleEdge(user, SEA, 100)).toBeCloseTo(400, 3);
  });
});

describe("roundCoord (제보 좌표 4자리 반올림)", () => {
  it("소수점 4자리로 반올림", () => {
    expect(roundCoord(33.123456)).toBe(33.1235);
    expect(roundCoord(126.98764)).toBe(126.9876);
    expect(roundLatLng({ lat: 33.00004, lng: 126.50006 })).toEqual({ lat: 33, lng: 126.5001 });
  });
});

describe("findNearbyDuplicates (제보 중복 감지)", () => {
  const candidates = [
    { id: "a", ...destinationPoint(SEA, 0, 10) },
    { id: "b", ...destinationPoint(SEA, 1, 25) },
    { id: "c", ...destinationPoint(SEA, 2, 31) },
    { id: "d", ...destinationPoint(SEA, 3, 500) },
  ];

  it("30m 안의 것만, 가까운 순으로", () => {
    const found = findNearbyDuplicates(SEA, candidates);
    expect(found.map((f) => f.id)).toEqual(["a", "b"]);
    expect(found[0].distanceM).toBeCloseTo(10, 3);
  });

  it("근처에 없으면 빈 목록", () => {
    expect(findNearbyDuplicates(destinationPoint(SEA, 0, 5000), candidates)).toEqual([]);
  });
});

describe("isValidLatLng", () => {
  it("범위 밖이나 숫자가 아니면 거부", () => {
    expect(isValidLatLng(SEA)).toBe(true);
    expect(isValidLatLng({ lat: 91, lng: 0 })).toBe(false);
    expect(isValidLatLng({ lat: NaN, lng: 0 })).toBe(false);
    expect(isValidLatLng(null)).toBe(false);
  });
});

describe("formatDistance", () => {
  it("1km 미만은 m, 이상은 km", () => {
    expect(formatDistance(849.6)).toBe("850m");
    expect(formatDistance(1234)).toBe("1.2km");
  });
});
