// 도감 목록. 로그인 정보가 없어도 구경할 수 있어요(모두 ??? 로 보여요).
import { getAdminSupabase } from "@/lib/supabase/admin";
import { toDexEntries } from "@/lib/server/dex";
import { fail, NO_STORE, readMyCollections, readViewer, signPhotos } from "@/lib/server/my-dex";

export async function GET(request: Request) {
  const viewer = await readViewer(request);
  if (viewer === "invalid") return fail("로그인 정보를 확인하지 못했어요. 새로고침해주세요.", 401);

  const [dol, mine] = await Promise.all([
    getAdminSupabase()
      .from("dolharubang")
      .select("id, name, official_name, region")
      .eq("is_published", true)
      .order("id"),
    readMyCollections(viewer?.id ?? null),
  ]);
  if (dol.error || !mine) return fail("도감을 불러오지 못했어요. 잠시 후 다시 시도해주세요.", 500);

  const entries = toDexEntries(dol.data, mine, await signPhotos(mine));
  return Response.json({ ok: true, entries }, { headers: NO_STORE });
}
