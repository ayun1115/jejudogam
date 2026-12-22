// 위치 인증 — 서버에서만 사용해요.
// 1) 카메라를 열 때 서버가 "1회용 촬영 토큰"을 발급해요(누가, 언제까지, 정해졌다면 어떤 돌하르방).
// 2) 사진을 올릴 때 토큰 + 촬영 순간 GPS를 함께 보내면, 서버가 아래를 모두 확인해요.
//    - 토큰이 진짜인지(서명), 내 것인지, 시간이 지나지 않았는지, 이미 쓰지 않았는지
//    - GPS 정확도가 너무 나쁘지 않은지, GPS 기록이 너무 오래되지 않았는지
//    - 돌하르방과의 거리가 기준 이내인지 (지도에서 찍으면 GPS로 어떤 돌하르방인지부터 찾아요)
// 사용자 좌표는 판정에만 쓰고 어디에도 저장하지 않아요.

import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import {
  CAPTURE_GPS_MAX_AGE_S,
  CAPTURE_MAX_ACCURACY_M,
  CAPTURE_RADIUS_M,
  CAPTURE_TOKEN_TTL_S,
} from "../constants";
import { distanceMeters, isValidLatLng, type LatLng } from "../geo";

/** 위치와 사진 확인을 이미 통과한 촬영. 남은 일은 후보 중 하나를 고르는 것뿐이에요 */
export type PassedCapture = {
  near: string[]; // 고를 수 있는 후보들
  photo: string; // 확인한 사진의 지문 (고르는 사이에 다른 사진으로 바꾸지 못하게)
  check: PhotoCheckResult;
};
/** AI 사진 확인 결과: 맞음 / AI가 대답하지 않아 건너뜀 / 꺼져 있음 */
export type PhotoCheckResult = "ok" | "skipped" | "off";

export const photoFingerprint = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("base64url");

export type CaptureTokenPayload = {
  jti: string; // 토큰 번호 (한 번 쓰면 다시 못 씀)
  uid: string; // 사용자
  did: string; // 돌하르방 id. 빈 글자면 "GPS로 찾기"
  passed?: PassedCapture;
  exp: number; // 만료 시각 (초)
};

function sign(body: string, secret: string) {
  return createHmac("sha256", `capture-token:${secret}`).update(body).digest("base64url");
}

export function issueCaptureToken(
  uid: string,
  did: string,
  secret: string,
  nowMs: number = Date.now(),
  passed?: PassedCapture,
): { token: string; payload: CaptureTokenPayload } {
  if (!secret) throw new Error("토큰 비밀 값이 비어 있어요.");
  const payload: CaptureTokenPayload = {
    jti: randomUUID(),
    uid,
    did,
    passed,
    exp: Math.floor(nowMs / 1000) + CAPTURE_TOKEN_TTL_S,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return { token: `${body}.${sign(body, secret)}`, payload };
}

export type TokenCheck =
  | { ok: true; payload: CaptureTokenPayload }
  | { ok: false; reason: "token_invalid" | "token_expired" | "token_wrong_user" };

export function readCaptureToken(
  token: string,
  uid: string,
  secret: string,
  nowMs: number = Date.now(),
): TokenCheck {
  const [body, sig] = String(token ?? "").split(".");
  if (!body || !sig) return { ok: false, reason: "token_invalid" };
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: "token_invalid" };
  }
  let payload: CaptureTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "token_invalid" };
  }
  if (payload.uid !== uid) return { ok: false, reason: "token_wrong_user" };
  if (Math.floor(nowMs / 1000) > payload.exp) return { ok: false, reason: "token_expired" };
  return { ok: true, payload };
}

export type CaptureFix = LatLng & {
  accuracyM: number; // GPS 오차 반경
  timestampMs: number; // 휴대폰이 위치를 잰 시각
};

export type FixCheck = { ok: true } | { ok: false; reason: "gps_invalid" | "gps_inaccurate" | "gps_stale" };

export type LocationCheck =
  | { ok: true; distanceM: number }
  | { ok: false; reason: "gps_invalid" | "gps_inaccurate" | "gps_stale" | "too_far"; distanceM?: number };

/** 촬영 순간 GPS를 믿을 만한지 (정확도, 잰 시각) */
export function checkCaptureFix(fix: CaptureFix, nowMs: number = Date.now()): FixCheck {
  if (!isValidLatLng(fix) || !Number.isFinite(fix.accuracyM) || !Number.isFinite(fix.timestampMs)) {
    return { ok: false, reason: "gps_invalid" };
  }
  if (fix.accuracyM <= 0 || fix.accuracyM > CAPTURE_MAX_ACCURACY_M) {
    return { ok: false, reason: "gps_inaccurate" };
  }
  const ageS = (nowMs - fix.timestampMs) / 1000;
  // 미래 시각(휴대폰 시계 차이)은 조금만 봐줘요
  if (ageS > CAPTURE_GPS_MAX_AGE_S || ageS < -CAPTURE_GPS_MAX_AGE_S) {
    return { ok: false, reason: "gps_stale" };
  }
  return { ok: true };
}

/** 촬영 순간 GPS가 돌하르방 기준 안에 있는지 판정해요 */
export function checkCaptureLocation(
  fix: CaptureFix,
  target: LatLng,
  nowMs: number = Date.now(),
): LocationCheck {
  const quality = checkCaptureFix(fix, nowMs);
  if (!quality.ok) return quality;
  const distanceM = distanceMeters(fix, target);
  if (distanceM > CAPTURE_RADIUS_M) return { ok: false, reason: "too_far", distanceM: Math.round(distanceM) };
  return { ok: true, distanceM: Math.round(distanceM) };
}

export type Candidate = LatLng & { id: string; pairGroup?: string | null };

/**
 * 내 위치 반경 안의 돌하르방 후보를 가까운 순으로 골라요.
 * 후보 중 하나라도 짝그룹이 있으면, 같은 짝그룹 돌하르방도 후보에 함께 넣어요
 * (몇 미터 떨어진 짝은 GPS로 구별할 수 없어서).
 */
export function findCaptureCandidates<T extends Candidate>(
  all: readonly T[],
  me: LatLng,
  radiusM: number = CAPTURE_RADIUS_M,
): T[] {
  const withDist = all.map((d) => ({ d, m: distanceMeters(me, d) }));
  const inside = withDist.filter((x) => x.m <= radiusM);
  const groups = new Set(inside.map((x) => x.d.pairGroup).filter((g): g is string => !!g));
  const picked = withDist.filter((x) => x.m <= radiusM || (x.d.pairGroup && groups.has(x.d.pairGroup)));
  return picked.sort((a, b) => a.m - b.m).map((x) => x.d);
}

/** 판정 결과를 사용자에게 보여줄 쉬운 문장 */
export const CAPTURE_REASON_TEXT: Record<string, string> = {
  token_invalid: "촬영 정보가 올바르지 않아요. 카메라를 다시 열어주세요.",
  token_expired: "촬영 시간이 지났어요. 카메라를 다시 열어 찍어주세요.",
  token_wrong_user: "촬영 정보가 올바르지 않아요. 카메라를 다시 열어주세요.",
  token_used: "이미 사용한 촬영이에요. 카메라를 다시 열어주세요.",
  gps_invalid: "위치를 받지 못했어요. 위치 권한을 확인해주세요.",
  gps_inaccurate: "위치가 정확하지 않아요. 하늘이 보이는 곳에서 잠시 기다린 뒤 찍어주세요.",
  gps_stale: "위치 정보가 오래됐어요. 다시 찍어주세요.",
  too_far: "아직 멀어요, 더 가까이 가보세요.",
  none_near: `여기서 ${CAPTURE_RADIUS_M}m 안에는 도감에 있는 돌하르방이 없어요. 지도에서 ? 구역을 확인해주세요.`,
  not_statue: "사진에서 돌하르방을 찾지 못했어요. 돌하르방이 화면에 크게 나오게 다시 찍어주세요.",
  different_statue: "이곳의 돌하르방과 달라 보여요. 얼굴이 잘 보이게 정면에서 다시 찍어주세요.",
  choose_invalid: "고른 돌하르방을 확인하지 못했어요. 다시 찍어주세요.",
};
