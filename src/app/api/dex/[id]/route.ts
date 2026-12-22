// 상세 카드 보기(GET)와 별명 바꾸기(PATCH)
import { getAdminSupabase, getRequestUser } from "@/lib/supabase/admin";
import { DETAIL_COLUMNS, dexNo, toDexDetail } from "@/lib/server/dex";
import { validateAlias } from "@/lib/alias";
import { PHOTO_URL_TTL_S } from "@/lib/constants";

const NO_STORE = { "cache-control": "private, no-store" };
const fail = (message: string, status: number) =>
  Response.json({ ok: false, message }, { status, headers: NO_STORE });

export async function GET(request: Request, ctx: RouteContext<"/api/dex/[id]">) {
  const { id } = await ctx.params;
  const hasAuth = request.headers.has("authorization");
  const user = hasAuth ? await getRequestUser(request) : null;
  if (hasAuth && !user) return fail("로그인 정보를 확인하지 못했어요. 새로고침해주세요.", 401);

  const sb = getAdminSupabase();
  const [dol, ids, mine] = await Promise.all([
    sb.from("dolharubang").select(DETAIL_COLUMNS).eq("id", id).eq("is_published", true).maybeSingle(),
    sb.from("dolharubang").select("id").eq("is_published", true).order("id"),
    user
      ? sb
          .from("collections")
          .select("dolharubang_id, alias, photo_path, collected_at, is_demo")
          .eq("user_id", user.id)
          .eq("dolharubang_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (dol.error || ids.error || mine.error) return fail("카드를 불러오지 못했어요. 잠시 후 다시 시도해주세요.", 500);
  if (!dol.data) return fail("도감에 없는 돌하르방이에요.", 404);

  let photoUrl: string | null = null;
  if (mine.data?.photo_path) {
    const signed = await sb.storage.from("capture-photos").createSignedUrl(mine.data.photo_path, PHOTO_URL_TTL_S);
    photoUrl = signed.data?.signedUrl ?? null;
  }
  const no = dexNo(ids.data.findIndex((d) => d.id === id));
  return Response.json({ ok: true, detail: toDexDetail(dol.data, no, mine.data, photoUrl) }, { headers: NO_STORE });
}

/** { alias: "새 별명" } 으로 저장, { alias: null } 이면 원래 이름으로 되돌려요 */
export async function PATCH(request: Request, ctx: RouteContext<"/api/dex/[id]">) {
  const { id } = await ctx.params;
  const user = await getRequestUser(request);
  if (!user) return fail("로그인 정보가 없어요. 새로고침해주세요.", 401);

  const body = (await request.json().catch(() => null)) as { alias?: unknown } | null;
  let alias: string | null;
  if (body?.alias === null) {
    alias = null;
  } else if (typeof body?.alias === "string") {
    const checked = validateAlias(body.alias);
    if (!checked.ok) return fail(checked.error, 422);
    alias = checked.value;
  } else {
    return fail("보낸 내용이 올바르지 않아요.", 400);
  }

  const { data, error } = await getAdminSupabase()
    .from("collections")
    .update({ alias })
    .eq("user_id", user.id)
    .eq("dolharubang_id", id)
    .select("alias")
    .maybeSingle();
  if (error) return fail("별명을 저장하지 못했어요. 잠시 후 다시 시도해주세요.", 500);
  if (!data) return fail("먼저 도감에 채운 뒤 별명을 붙일 수 있어요.", 404);
  return Response.json({ ok: true, alias: data.alias }, { headers: NO_STORE });
}
