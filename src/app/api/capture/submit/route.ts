// 사진 등록: 촬영 토큰 + 촬영 순간 GPS를 확인한 뒤에만 도감에 채워요.
// 사용자 좌표는 판정에만 쓰고 저장하거나 기록(log)하지 않아요.
import { getAdminSupabase, getRequestUser, getServerSecret } from "@/lib/supabase/admin";
import { CAPTURE_REASON_TEXT, checkCaptureLocation, readCaptureToken } from "@/lib/server/capture";
import { baseNameOf } from "@/lib/dex";
import { isDemoModeAllowed } from "@/lib/env";

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/** 빈 칸은 NaN 으로 → "위치를 받지 못했어요" */
const num = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

function fail(reason: string, status = 400, extra: Record<string, unknown> = {}) {
  return Response.json({ ok: false, reason, message: CAPTURE_REASON_TEXT[reason] ?? reason, ...extra }, { status });
}

export async function POST(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return fail("로그인 정보가 없어요. 새로고침해주세요.", 401);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("보낸 내용이 올바르지 않아요.");

  // 1) 토큰
  const tokenCheck = readCaptureToken(String(form.get("token") ?? ""), user.id, getServerSecret());
  if (!tokenCheck.ok) return fail(tokenCheck.reason, 403);
  const { jti, did } = tokenCheck.payload;

  // 2) 사진 (앱 카메라에서 만든 JPEG만)
  const photo = form.get("photo");
  if (!(photo instanceof Blob) || photo.size === 0) return fail("사진이 없어요.");
  if (photo.size > MAX_PHOTO_BYTES) return fail("사진이 너무 커요.");
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) return fail("사진 형식이 올바르지 않아요.");

  const sb = getAdminSupabase();
  const { data: target, error: targetError } = await sb
    .from("dolharubang")
    .select("id, name, official_name, lat, lng")
    .eq("id", did)
    .eq("is_published", true)
    .maybeSingle();
  if (targetError) return fail("잠시 후 다시 시도해주세요.", 500);
  if (!target) return fail("도감에 없는 돌하르방이에요.", 404);

  // 3) 위치 (데모 모드는 허용된 경우에만 위치 확인을 건너뛰고 "데모"로 표시)
  const isDemo = form.get("demo") === "1" && isDemoModeAllowed();
  if (!isDemo) {
    const loc = checkCaptureLocation(
      {
        lat: num(form.get("lat")),
        lng: num(form.get("lng")),
        accuracyM: num(form.get("accuracy")),
        timestampMs: num(form.get("timestamp")),
      },
      { lat: target.lat, lng: target.lng },
    );
    if (!loc.ok) return fail(loc.reason, 422, loc.distanceM ? { distanceM: loc.distanceM } : {});
  }

  // 4) 토큰은 한 번만 (위치까지 통과한 뒤에 사용 처리 → 멀어서 실패하면 다시 시도 가능)
  const used = await sb.from("capture_token_uses").insert({ jti });
  if (used.error) return fail(used.error.code === "23505" ? "token_used" : "잠시 후 다시 시도해주세요.", 409);
  // 하루 지난 토큰 기록은 정리해요 (실패해도 등록에는 영향 없음)
  await sb.from("capture_token_uses").delete().lt("used_at", new Date(Date.now() - 86_400_000).toISOString());

  // 5) 사진 저장 → 도감 채우기 (이미 있으면 사진 바꾸기 + 예전 사진 지우기)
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

  return Response.json({ ok: true, id: did, name: existing?.alias ?? baseNameOf(target), replaced: Boolean(existing), isDemo });
}
