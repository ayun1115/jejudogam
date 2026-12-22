// 사진 등록: 촬영 토큰 + 촬영 순간 GPS를 확인한 뒤에만 도감에 채워요.
// 지도에서 바로 찍은 사진은, 찍은 위치에서 가까운 돌하르방을 GPS로 찾아서 채워요.
// AI 사진 확인이 켜져 있으면, GPS가 찾은 돌하르방이 사진에도 있는지 한 번 더 봐요.
// 사용자 좌표는 판정에만 쓰고 저장하거나 기록(log)하지 않아요.
import { getAdminSupabase, getRequestUser, getServerSecret } from "@/lib/supabase/admin";
import {
  CAPTURE_REASON_TEXT,
  checkCaptureFix,
  checkCaptureLocation,
  findCaptureCandidates,
  issueCaptureToken,
  photoFingerprint,
  readCaptureToken,
  type PhotoCheckResult,
} from "@/lib/server/capture";
import { toDexEntries } from "@/lib/server/dex";
import { checkPhoto, isPhotoCheckOn } from "@/lib/server/photo-check";
import { readMyCollections } from "@/lib/server/my-dex";
import { CAPTURE_TOKEN_TTL_S } from "@/lib/constants";
import { baseNameOf } from "@/lib/dex";
import { isDemoModeAllowed } from "@/lib/env";

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/** 빈 칸은 NaN 으로 → "위치를 받지 못했어요" */
const num = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

function fail(reason: string, status = 400, extra: Record<string, unknown> = {}) {
  return Response.json({ ok: false, reason, message: CAPTURE_REASON_TEXT[reason] ?? reason, ...extra }, { status });
}

async function readRefPhoto(path: string): Promise<Uint8Array | null> {
  const { data } = await getAdminSupabase().storage.from("ref-photos").download(path);
  return data ? new Uint8Array(await data.arrayBuffer()) : null;
}

export async function POST(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return fail("로그인 정보가 없어요. 새로고침해주세요.", 401);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("보낸 내용이 올바르지 않아요.");

  // 1) 토큰
  const tokenCheck = readCaptureToken(String(form.get("token") ?? ""), user.id, getServerSecret());
  if (!tokenCheck.ok) return fail(tokenCheck.reason, 403);
  const { jti, did: fixedId, passed } = tokenCheck.payload;

  // 2) 사진 (앱 카메라에서 만든 JPEG만)
  const photo = form.get("photo");
  if (!(photo instanceof Blob) || photo.size === 0) return fail("사진이 없어요.");
  if (photo.size > MAX_PHOTO_BYTES) return fail("사진이 너무 커요.");
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) return fail("사진 형식이 올바르지 않아요.");

  const sb = getAdminSupabase();
  const [dol, mine] = await Promise.all([
    sb
      .from("dolharubang")
      .select("id, name, official_name, region, lat, lng, pair_group, ref_photo_path")
      .eq("is_published", true)
      .order("id"),
    readMyCollections(user.id),
  ]);
  if (dol.error || !mine) return fail("잠시 후 다시 시도해주세요.", 500);
  const rows = dol.data;

  // 3) 위치 → 어떤 돌하르방인지 (데모 모드는 허용된 경우에만 위치 확인을 건너뛰고 "데모"로 표시)
  const isDemo = form.get("demo") === "1" && isDemoModeAllowed();
  const fix = {
    lat: num(form.get("lat")),
    lng: num(form.get("lng")),
    accuracyM: num(form.get("accuracy")),
    timestampMs: num(form.get("timestamp")),
  };
  const collected = new Set(mine.map((c) => c.dolharubang_id));
  let candidates: typeof rows; // 가까운 순
  let photoCheck: PhotoCheckResult = "off";
  if (fixedId) {
    // 카드에서 "사진 바꾸기": 정해진 돌하르방 앞인지 확인
    candidates = rows.filter((d) => d.id === fixedId);
    if (candidates.length > 0 && !isDemo) {
      const loc = checkCaptureLocation(fix, candidates[0]);
      if (!loc.ok) return fail(loc.reason, 422, loc.distanceM ? { distanceM: loc.distanceM } : {});
    }
  } else if (passed) {
    // 조금 전 위치와 사진 확인을 통과한 후보 중에서 고른 경우
    const choice = form.get("choice");
    candidates = rows.filter((d) => d.id === choice && passed.near.includes(d.id));
    if (candidates.length === 0 || photoFingerprint(bytes) !== passed.photo) return fail("choose_invalid", 422);
    photoCheck = passed.check;
  } else if (isDemo) {
    // 데모 위치는 첫 번째 못 찾은 돌하르방 근처예요
    candidates = [rows.find((d) => !collected.has(d.id)) ?? rows[0]].filter(Boolean);
  } else {
    const quality = checkCaptureFix(fix);
    if (!quality.ok) return fail(quality.reason, 422);
    candidates = findCaptureCandidates(
      rows.map((d) => ({ ...d, pairGroup: d.pair_group })),
      fix,
    );
    if (candidates.length === 0) return fail("none_near", 422);
  }
  if (candidates.length === 0) return fail("도감에 없는 돌하르방이에요.", 404);

  // 4) 사진 → GPS가 찾은 돌하르방이 맞는지 AI가 보조로 확인 (꺼져 있거나 대답이 없으면 GPS만으로 판단)
  if (!passed && isPhotoCheckOn()) {
    const verdict = await checkPhoto(
      bytes,
      candidates.map((d) => ({
        id: d.id,
        // 데모는 진짜 그 돌하르방 앞이 아니라서 기준 사진과 비교하지 않아요
        loadRef: d.ref_photo_path && !isDemo ? () => readRefPhoto(d.ref_photo_path) : null,
      })),
    );
    if (!verdict.ok) return fail(verdict.reason, 422);
    photoCheck = verdict.check;
    candidates = candidates.filter((d) => verdict.ids.includes(d.id));
  }

  // 5) 여러 개가 남았거나 이미 채운 칸이면, 저장하기 전에 본인에게 물어봐요 (이름은 보내지 않아요)
  const confirmed = fixedId || passed || isDemo; // 이미 정해진 경우
  if (!confirmed && (candidates.length > 1 || collected.has(candidates[0].id))) {
    const entries = new Map(toDexEntries(rows, mine, new Map()).map((e) => [e.id, e]));
    const near: string[] = candidates.map((d) => d.id);
    const { token } = issueCaptureToken(user.id, "", getServerSecret(), Date.now(), {
      near,
      photo: photoFingerprint(bytes),
      check: photoCheck,
    });
    return Response.json(
      { ok: false, reason: "choose", token, expiresInS: CAPTURE_TOKEN_TTL_S, candidates: near.map((id) => entries.get(id)) },
      { status: 409 },
    );
  }
  const target = candidates[0];
  const did: string = target.id;

  // 6) 토큰은 한 번만 (확인을 모두 통과한 뒤에 사용 처리 → 멀어서 실패하면 다시 시도 가능)
  const used = await sb.from("capture_token_uses").insert({ jti });
  if (used.error) return fail(used.error.code === "23505" ? "token_used" : "잠시 후 다시 시도해주세요.", 409);
  // 하루 지난 토큰 기록은 정리해요 (실패해도 등록에는 영향 없음)
  await sb.from("capture_token_uses").delete().lt("used_at", new Date(Date.now() - 86_400_000).toISOString());

  // 7) 사진 저장 → 도감 채우기 (이미 있으면 사진 바꾸기 + 예전 사진 지우기)
  const path = `${user.id}/${did}-${Date.now()}.jpg`;
  const up = await sb.storage.from("capture-photos").upload(path, bytes, { contentType: "image/jpeg" });
  if (up.error) return fail("사진을 올리지 못했어요. 잠시 후 다시 시도해주세요.", 500);

  const { data: existing } = await sb
    .from("collections")
    .select("id, photo_path, alias")
    .eq("user_id", user.id)
    .eq("dolharubang_id", did)
    .maybeSingle();

  if (existing) {
    const { error } = await sb
      .from("collections")
      .update({ photo_path: path, photo_updated_at: new Date().toISOString(), is_demo: isDemo })
      .eq("id", existing.id);
    if (error) {
      await sb.storage.from("capture-photos").remove([path]);
      return fail("저장하지 못했어요. 잠시 후 다시 시도해주세요.", 500);
    }
    if (existing.photo_path) await sb.storage.from("capture-photos").remove([existing.photo_path]);
  } else {
    const { error } = await sb
      .from("collections")
      .insert({ user_id: user.id, dolharubang_id: did, photo_path: path, is_demo: isDemo });
    if (error) {
      await sb.storage.from("capture-photos").remove([path]);
      return fail("저장하지 못했어요. 잠시 후 다시 시도해주세요.", 500);
    }
  }

  return Response.json({ ok: true, id: did, name: existing?.alias ?? baseNameOf(target), replaced: Boolean(existing), isDemo, photoCheck });
}
