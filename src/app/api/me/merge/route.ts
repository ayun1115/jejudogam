// 도감 합치기: 로그인 없이 모은 도감을, 이미 있던 구글 계정으로 옮겨요.
// 두 계정의 로그인 표(토큰)를 모두 가진 사람만 할 수 있어요.
import { mergeAccounts } from "@/lib/server/account";
import { fail, NO_STORE } from "@/lib/server/my-dex";
import { getRequestUser } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const to = await getRequestUser(request);
  const body = (await request.json().catch(() => null)) as { fromToken?: unknown } | null;
  if (!to || to.isAnonymous || typeof body?.fromToken !== "string") return fail("로그인 정보를 확인하지 못했어요.", 401);
  const from = await getRequestUser(new Request(request.url, { headers: { authorization: `Bearer ${body.fromToken}` } }));
  // 로그인한 계정끼리는 합치지 않아요. 익명 도감만 옮겨요.
  if (!from || !from.isAnonymous) return fail("옮길 도감을 찾지 못했어요.", 422);
  if (from.id === to.id) return Response.json({ ok: true, moved: 0 }, { headers: NO_STORE });
  const done = await mergeAccounts(from.id, to.id);
  if (!done) return fail("도감을 다 옮기지 못했어요. 다시 시도해주세요.", 500);
  return Response.json({ ok: true, moved: done.moved }, { headers: NO_STORE });
}
