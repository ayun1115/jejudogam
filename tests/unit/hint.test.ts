import { describe, expect, it } from "vitest";
import { computeHintCircle } from "@/lib/server/hint";
import { distanceMeters } from "@/lib/geo";
import { HINT_RADIUS_MAX_M, HINT_RADIUS_MIN_M } from "@/lib/constants";

// [예시] 테스트용 좌표: 바다 위 (실제 장소 아님)
const SEA = { lat: 33.0, lng: 126.5 };
const SALT = "test-salt-only-for-unit-tests";

describe("computeHintCircle (오프셋 원 계산)", () => {
  it("반지름은 1.5~2.5km", () => {
    for (let i = 0; i < 200; i++) {
      const { radiusM } = computeHintCircle(`id-${i}`, SEA, SALT);
      expect(radiusM).toBeGreaterThanOrEqual(HINT_RADIUS_MIN_M);
      expect(radiusM).toBeLessThanOrEqual(HINT_RADIUS_MAX_M);
    }
  });

  it("실제 위치는 항상 원 안에 있다", () => {
    for (let i = 0; i < 200; i++) {
      const { center, radiusM } = computeHintCircle(`id-${i}`, SEA, SALT);
      expect(distanceMeters(center, SEA)).toBeLessThan(radiusM);
    }
  });

  it("같은 돌하르방은 항상 같은 원", () => {
    expect(computeHintCircle("x", SEA, SALT)).toEqual(computeHintCircle("x", SEA, SALT));
  });

  it("중심이 실제 위치와 일부러 어긋나 있다", () => {
    let moved = 0;
    for (let i = 0; i < 50; i++) {
      const { center } = computeHintCircle(`id-${i}`, SEA, SALT);
      if (distanceMeters(center, SEA) > 1) moved++;
    }
    expect(moved).toBeGreaterThan(45);
  });

  it("비밀 값이 다르면 원도 다르다", () => {
    const a = computeHintCircle("x", SEA, SALT);
    const b = computeHintCircle("x", SEA, "another-salt");
    expect(a.center).not.toEqual(b.center);
  });

  it("비밀 값이 없으면 오류", () => {
    expect(() => computeHintCircle("x", SEA, "")).toThrow();
  });
});
