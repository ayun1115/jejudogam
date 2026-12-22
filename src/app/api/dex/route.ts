// 도감 목록. 로그인 정보가 없어도 구경할 수 있어요(모두 ??? 로 보여요).
import { getAdminSupabase, getRequestUser } from "@/lib/supabase/admin";
import { toDexEntries, type CollectionRow } from "@/lib/server/dex";
import { PHOTO_URL_TTL_S } from "@/lib/constants";

const NO_STORE = { "cache-control": "private, no-store" };
const fail = (message: string, status: number) =>
  Response.json({ ok: false, message }, { status, headers: NO_STORE });

export async function GET(request: Request) {
  const hasAuth = request.headers.has("authorization");
  const user = hasAuth ? await getRequestUser(request) : null;
  // 로그인 정보를 보냈는데 확인이 안 되면, 빈 도감으로 오해하지 않게 오류로 알려요
  if (hasAuth && !user) return fail("로그인 정보를 확인하지 못했어요. 새로고침해주세요.", 401);

  const sb = getAdminSupabase();
  const [dol, mine] = await Promise.all([
    sb.from("dolharubang").select("id, name, official_name, region").eq("is_published", true).order("id"),
    user
      ? sb
          .from("collections")
          .select("dolharubang_id, alias, photo_path, collected_at, is_demo")
          .eq("user_id", user.id)
      : Promise.resolve({ data: [] as CollectionRow[], error: null }),
  ]);
  if (dol.error || mine.error) return fail("도감을 불러오지 못했어요. 잠시 후 다시 시도해주세요.", 500);

  // 사진 보관함은 비공개라서, 잠깐만 열리는 주소를 만들어 보내요
  const paths = mine.data.map((c) => c.photo_path).filter((p): p is string => !!p);
  const urls = new Map<string, string>();
  if (paths.length > 0) {
    const signed = await sb.storage.from("capture-photos").createSignedUrls(paths, PHOTO_URL_TTL_S);
    for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }

  return Response.json({ ok: true, entries: toDexEntries(dol.data, mine.data, urls) }, { headers: NO_STORE });
}
