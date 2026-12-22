// 지도 데이터. 못 찾은 곳은 "?" 원으로만, 찾은 곳은 정확한 위치와 내 사진으로 보내요.
import { getAdminSupabase, getServerSecret } from "@/lib/supabase/admin";
import { toMapTargets } from "@/lib/server/map";
import { fail, NO_STORE, readMyCollections, readViewer, signPhotos } from "@/lib/server/my-dex";

export async function GET(request: Request) {
  const viewer = await readViewer(request);
  if (viewer === "invalid") return fail("로그인 정보를 확인하지 못했어요. 새로고침해주세요.", 401);

  const [dol, mine] = await Promise.all([
    getAdminSupabase()
      .from("dolharubang")
      .select("id, name, official_name, region, lat, lng")
      .eq("is_published", true)
      .order("id"),
    readMyCollections(viewer?.id ?? null),
  ]);
  if (dol.error || !mine) return fail("지도 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.", 500);

  const targets = toMapTargets(dol.data, mine, await signPhotos(mine), getServerSecret());
  return Response.json({ ok: true, targets }, { headers: NO_STORE });
}
