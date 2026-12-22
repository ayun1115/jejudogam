// 카메라를 열 때: 1회용 촬영 토큰 발급
import { getAdminSupabase, getRequestUser, getServerSecret } from "@/lib/supabase/admin";
import { issueCaptureToken } from "@/lib/server/capture";
import { CAPTURE_TOKEN_TTL_S } from "@/lib/constants";

export async function POST(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return Response.json({ ok: false, message: "로그인 정보가 없어요. 새로고침해주세요." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { dolharubangId?: unknown };
  const did = typeof body.dolharubangId === "string" ? body.dolharubangId.slice(0, 40) : "";
  if (!did) return Response.json({ ok: false, message: "어떤 돌하르방인지 알 수 없어요." }, { status: 400 });

  const { data, error } = await getAdminSupabase()
    .from("dolharubang")
    .select("id")
    .eq("id", did)
    .eq("is_published", true)
    .maybeSingle();
  if (error) return Response.json({ ok: false, message: "잠시 후 다시 시도해주세요." }, { status: 500 });
  if (!data) return Response.json({ ok: false, message: "도감에 없는 돌하르방이에요." }, { status: 404 });

  const { token } = issueCaptureToken(user.id, did, getServerSecret());
  return Response.json({ ok: true, token, expiresInS: CAPTURE_TOKEN_TTL_S });
}
