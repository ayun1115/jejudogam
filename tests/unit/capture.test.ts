import { describe, expect, it } from "vitest";
import {
  checkCaptureLocation,
  findCaptureCandidates,
  issueCaptureToken,
  readCaptureToken,
} from "@/lib/server/capture";
import { destinationPoint } from "@/lib/geo";
import { CAPTURE_TOKEN_TTL_S } from "@/lib/constants";

const SECRET = "test-secret";
const NOW = 1_800_000_000_000;
// [예시] 바다 위 좌표 (실제 돌하르방 아님)
const TARGET = { lat: 33.05, lng: 126.4 };
const at = (m: number) => destinationPoint(TARGET, 0, m);

describe("촬영 토큰", () => {
  it("발급한 토큰은 같은 사용자에게 유효해요", () => {
    const { token, payload } = issueCaptureToken("u1", "EX-001", SECRET, NOW);
    const r = readCaptureToken(token, "u1", SECRET, NOW + 1000);
    expect(r).toEqual({ ok: true, payload });
  });
  it("시간이 지나면 만료돼요", () => {
    const { token } = issueCaptureToken("u1", "EX-001", SECRET, NOW);
    const r = readCaptureToken(token, "u1", SECRET, NOW + (CAPTURE_TOKEN_TTL_S + 1) * 1000);
    expect(r).toEqual({ ok: false, reason: "token_expired" });
  });
  it("다른 사용자의 토큰은 안 돼요", () => {
    const { token } = issueCaptureToken("u1", "EX-001", SECRET, NOW);
    expect(readCaptureToken(token, "u2", SECRET, NOW)).toEqual({ ok: false, reason: "token_wrong_user" });
  });
  it("내용을 고친 토큰은 서명이 맞지 않아요", () => {
    const { token } = issueCaptureToken("u1", "EX-001", SECRET, NOW);
    const [body, sig] = token.split(".");
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    p.exp += 9999;
    const forged = `${Buffer.from(JSON.stringify(p)).toString("base64url")}.${sig}`;
    expect(readCaptureToken(forged, "u1", SECRET, NOW)).toEqual({ ok: false, reason: "token_invalid" });
    expect(readCaptureToken("엉터리", "u1", SECRET, NOW)).toEqual({ ok: false, reason: "token_invalid" });
    expect(readCaptureToken(token, "u1", "other-secret", NOW)).toEqual({ ok: false, reason: "token_invalid" });
  });
});

describe("GPS로 찾을 때의 토큰", () => {
  it("위치 확인을 통과한 후보만 토큰에 담겨요", () => {
    const { token } = issueCaptureToken("u1", "", SECRET, NOW, { near: ["EX-A", "EX-B"], photo: "p", check: "off" });
    expect(readCaptureToken(token, "u1", SECRET, NOW)).toMatchObject({ ok: true, payload: { did: "", passed: { near: ["EX-A", "EX-B"], photo: "p" } } });
    const plain = readCaptureToken(issueCaptureToken("u1", "", SECRET, NOW).token, "u1", SECRET, NOW);
    expect(plain.ok && plain.payload.passed).toBeUndefined();
  });
});

describe("촬영 위치 판정", () => {
  const fix = (m: number, accuracyM = 10, ageS = 2) => ({ ...at(m), accuracyM, timestampMs: NOW - ageS * 1000 });

  it("50m 안이면 성공", () => {
    expect(checkCaptureLocation(fix(30), TARGET, NOW)).toEqual({ ok: true, distanceM: 30 });
  });
  it("50m 밖이면 멀다고 알려줘요", () => {
    expect(checkCaptureLocation(fix(80), TARGET, NOW)).toMatchObject({ ok: false, reason: "too_far", distanceM: 80 });
  });
  it("정확도가 나쁘면 막아요", () => {
    expect(checkCaptureLocation(fix(10, 120), TARGET, NOW)).toEqual({ ok: false, reason: "gps_inaccurate" });
    expect(checkCaptureLocation(fix(10, 0), TARGET, NOW)).toEqual({ ok: false, reason: "gps_inaccurate" });
  });
  it("GPS 기록이 오래되면 막아요", () => {
    expect(checkCaptureLocation(fix(10, 10, 120), TARGET, NOW)).toEqual({ ok: false, reason: "gps_stale" });
  });
  it("엉터리 좌표는 막아요", () => {
    expect(
      checkCaptureLocation({ lat: 999, lng: 0, accuracyM: 5, timestampMs: NOW }, TARGET, NOW),
    ).toEqual({ ok: false, reason: "gps_invalid" });
  });
});

describe("후보 추리기 (짝그룹)", () => {
  const A = { id: "EX-A", ...at(0), pairGroup: "EX-GATE" };
  const B = { id: "EX-B", ...destinationPoint(TARGET, Math.PI / 2, 60), pairGroup: "EX-GATE" };
  const C = { id: "EX-C", ...at(500), pairGroup: null };
  const D = { id: "EX-D", ...at(20) };

  it("반경 안 후보를 가까운 순으로", () => {
    expect(findCaptureCandidates([C, D, A], at(5)).map((d) => d.id)).toEqual(["EX-A", "EX-D"]);
  });
  it("짝그룹은 반경 밖이어도 같이 후보가 돼요", () => {
    expect(findCaptureCandidates([A, B, C], at(0)).map((d) => d.id)).toEqual(["EX-A", "EX-B"]);
  });
  it("아무것도 없으면 빈 목록", () => {
    expect(findCaptureCandidates([C], at(0))).toEqual([]);
  });
});
