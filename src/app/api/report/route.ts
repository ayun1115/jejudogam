// 제보 보내기: 새 돌하르방(new) 또는 위치 고치기(correction).
// 누가 보냈는지는 제보에 적지 않고, 하루에 몇 번 보냈는지만 따로 세요.
import { randomUUID } from "node:crypto";
import { REPORT_LIMIT_PER_DAY } from "@/lib/constants";
import { findNearbyDuplicates, roundLatLng } from "@/lib/geo";
import { checkReportFix, checkReportText } from "@/lib/report";
import { cleanJpeg, readReportPhoto } from "@/lib/server/report-photo";
import { fail, NO_STORE } from "@/lib/server/my-dex";
import { getAdminSupabase, getRequestUser } from "@/lib/supabase/admin";

const LATER = "제보를 보내지 못했어요. 잠시 후 다시 시도해주세요.";
const text = (v: FormDataEntryValue | null) => (typeof v === "string" ? v : "");
const num = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);
/** 한국 날짜 (예: 2026-12-22) */
const today = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

export async function POST(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return fail("로그인 정보를 확인하지 못했어요. 새로고침해주세요.", 401);
  const form = await request.formData().catch(() => null);
  if (!form) return fail("보낸 내용이 올바르지 않아요.", 400);

  // 1) 내용, 동의, 위치, 사진 검사
  const kind = text(form.get("kind"));
  if (kind !== "new" && kind !== "correction") return fail("보낸 내용이 올바르지 않아요.", 400);
  const checked = checkReportText({
    kind,
    name: text(form.get("name")),
    description: text(form.get("description")),
    targetId: text(form.get("targetId")),
  });
  if (!checked.ok) return fail(checked.error, 422);
  if (form.get("consent") !== "1") return fail("위치 저장에 동의해야 제보할 수 있어요.", 422);
  const fix = { lat: num(form.get("lat")), lng: num(form.get("lng")), accuracyM: num(form.get("accuracy")) };
  const badFix = checkReportFix(fix);
  if (badFix) return fail(badFix, 422);
  const at = roundLatLng(fix);
  const photo = await readReportPhoto(form.get("photo"));
  if (photo === "invalid") return fail("사진 형식이 올바르지 않아요. 다른 사진을 골라주세요.", 422);

  // 2) 오늘 몇 번 보냈는지
  const sb = getAdminSupabase();
  const day = today();
  const quota = await sb.from("report_quota").select("count").eq("user_id", user.id).eq("day", day).maybeSingle();
  if (quota.error) return fail(LATER, 500);
  const count: number = quota.data?.count ?? 0;
  if (count >= REPORT_LIMIT_PER_DAY) return fail(`제보는 하루에 ${REPORT_LIMIT_PER_DAY}번까지 할 수 있어요. 내일 다시 보내주세요.`, 429);

  // 3) 가까이에 이미 있는지 (새 제보만). 있으면 한 번 물어보고, 그래도 보내면 관리자에게 표시해요.
  const { value } = checked;
  let note: string | null = null;
  const dol = await sb.from("dolharubang").select("id, region, lat, lng").eq("is_published", true);
  if (dol.error) return fail(LATER, 500);
  if (value.kind === "new") {
    const pending = await sb.from("reports").select("id, report_locations(lat, lng)").eq("kind", "new").eq("status", "pending");
    if (pending.error) return fail(LATER, 500);
    // 관계 이름으로 읽으면 하나일 때도 있고 목록일 때도 있어요
    const waiting = pending.data.flatMap((r) => r.report_locations ?? []).map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }));
    if (findNearbyDuplicates(at, dol.data).length > 0) note = "중복 의심: 30m 안에 도감 돌하르방이 있음";
    else if (findNearbyDuplicates(at, waiting).length > 0) note = "중복 의심: 30m 안에 확인을 기다리는 제보가 있음";
    if (note && form.get("force") !== "1") {
      return Response.json(
        { ok: false, reason: "duplicate", message: "가까이에 이미 도감에 있거나 제보된 돌하르방이 있어요. 다른 돌하르방이 맞나요?" },
        { status: 409, headers: NO_STORE },
      );
    }
  } else if (!dol.data.some((d) => d.id === value.targetId)) {
    return fail("도감에 없는 돌하르방이에요.", 404);
  }

  // 4) 횟수를 먼저 세고 저장해요. 저장에 실패하면 횟수도 되돌려요.
  //    방금 읽은 숫자 그대로일 때만 올려서, 동시에 여러 번 보내도 횟수를 속일 수 없어요.
  const change = (from: number, to: number) =>
    sb.from("report_quota").update({ count: to }).eq("user_id", user.id).eq("day", day).eq("count", from).select("count");
  if (!quota.data && (await sb.from("report_quota").insert({ user_id: user.id, day, count: 0 })).error) return fail(LATER, 409);
  const counted = await change(count, count + 1);
  if (counted.error || counted.data.length === 0) return fail(LATER, 409);
  const id = randomUUID();
  const path = photo ? `${id}/photo.jpg` : null;
  const saved = await (async () => {
    if (photo && path) {
      const up = await sb.storage.from("report-photos").upload(path, cleanJpeg(photo), { contentType: "image/jpeg" });
      if (up.error) return false;
    }
    const report = await sb.from("reports").insert({
      id,
      kind: value.kind,
      name: value.name || null,
      target_dolharubang_id: value.targetId || null,
      description: value.description || null,
      region: value.kind === "new" ? nearestRegion(at, dol.data) : null,
      photo_path: path,
      admin_note: note,
    });
    if (report.error) return false;
    const location = await sb.from("report_locations").insert({ report_id: id, ...at });
    if (!location.error) return true;
    await sb.from("reports").delete().eq("id", id);
    return false;
  })();
  if (!saved) {
    if (path) await sb.storage.from("report-photos").remove([path]);
    await change(count + 1, count);
    return fail(LATER, 500);
  }
  return Response.json({ ok: true, left: REPORT_LIMIT_PER_DAY - count - 1 }, { headers: NO_STORE });
}

/** 지역은 가장 가까운 도감 돌하르방의 지역으로 적어둬요 (관리자가 고칠 수 있어요) */
function nearestRegion(p: { lat: number; lng: number }, rows: { region: string; lat: number; lng: number }[]): string | null {
  const far = (r: { lat: number; lng: number }) => (r.lat - p.lat) ** 2 + ((r.lng - p.lng) * 0.83) ** 2;
  return rows.length ? rows.reduce((a, b) => (far(b) < far(a) ? b : a)).region : null;
}
