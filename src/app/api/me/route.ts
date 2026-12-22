// 내 정보: 닉네임 보기(GET)·바꾸기(PATCH), 탈퇴(DELETE)
import { hasBannedWord } from "@/lib/alias";
import { defaultNickname, validateNickname } from "@/lib/nickname";
import { deleteAccount } from "@/lib/server/account";
import { fail, NO_STORE, readViewer } from "@/lib/server/my-dex";
import { getAdminSupabase, getRequestUser } from "@/lib/supabase/admin";

const NEED_LOGIN = "로그인 정보를 확인하지 못했어요. 새로고침해주세요.";

/** 닉네임을 정하기 전에는 내 번호로 만든 "탐험가1234"를 보여줘요 (볼 때마다 같아요) */
const firstNickname = (userId: string) => defaultNickname(() => parseInt(userId.slice(0, 8), 16) / 2 ** 32);

export async function GET(request: Request) {
  const viewer = await readViewer(request);
  if (viewer === "invalid") return fail(NEED_LOGIN, 401);
  if (!viewer) return Response.json({ ok: true, nickname: null }, { headers: NO_STORE });
  const { data, error } = await getAdminSupabase().from("profiles").select("nickname").eq("user_id", viewer.id).maybeSingle();
  if (error) return fail("내 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.", 500);
  return Response.json({ ok: true, nickname: data?.nickname ?? firstNickname(viewer.id) }, { headers: NO_STORE });
}

export async function PATCH(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return fail(NEED_LOGIN, 401);
  const body = (await request.json().catch(() => null)) as { nickname?: unknown } | null;
  if (typeof body?.nickname !== "string") return fail("보낸 내용이 올바르지 않아요.", 400);
  const checked = validateNickname(body.nickname.normalize("NFC"));
  if (!checked.ok) return fail(checked.error, 422);
  if (hasBannedWord(checked.value)) return fail("쓸 수 없는 말이 들어 있어요. 다른 닉네임을 지어주세요.", 422);
  const { error } = await getAdminSupabase()
    .from("profiles")
    .upsert({ user_id: user.id, nickname: checked.value, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return fail("닉네임을 저장하지 못했어요. 잠시 후 다시 시도해주세요.", 500);
  return Response.json({ ok: true, nickname: checked.value }, { headers: NO_STORE });
}

export async function DELETE(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return fail(NEED_LOGIN, 401);
  if (!(await deleteAccount(user.id))) return fail("다 지우지 못했어요. 잠시 후 다시 눌러주세요.", 500);
  return Response.json({ ok: true }, { headers: NO_STORE });
}
