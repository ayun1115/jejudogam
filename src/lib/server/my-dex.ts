// 도감 목록과 지도가 함께 쓰는 "내 기록 읽기" — 서버에서만 사용해요.
import { getAdminSupabase, getRequestUser } from "@/lib/supabase/admin";
import { PHOTO_URL_TTL_S } from "@/lib/constants";
import type { CollectionRow } from "./dex";

export const NO_STORE = { "cache-control": "private, no-store" };
export const fail = (message: string, status: number) =>
  Response.json({ ok: false, message }, { status, headers: NO_STORE });

/**
 * 요청한 사람을 확인해요. 로그인 정보가 없으면 null(구경 모드).
 * 로그인 정보를 보냈는데 확인이 안 되면, 빈 도감으로 오해하지 않게 "invalid" 로 알려요.
 */
export async function readViewer(request: Request): Promise<{ id: string } | null | "invalid"> {
  if (!request.headers.has("authorization")) return null;
  return (await getRequestUser(request)) ?? "invalid";
}

/** 내가 채운 칸 전부. 읽지 못하면 null. */
export async function readMyCollections(userId: string | null): Promise<CollectionRow[] | null> {
  if (!userId) return [];
  const { data, error } = await getAdminSupabase()
    .from("collections")
    .select("dolharubang_id, alias, photo_path, collected_at, is_demo")
    .eq("user_id", userId);
  return error ? null : data;
}

/** 사진 보관함은 비공개라서, 잠깐만 열리는 주소를 만들어요 */
export async function signPhotos(mine: readonly CollectionRow[]): Promise<Map<string, string>> {
  const paths = mine.map((c) => c.photo_path).filter((p): p is string => !!p);
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const signed = await getAdminSupabase().storage.from("capture-photos").createSignedUrls(paths, PHOTO_URL_TTL_S);
  for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  return urls;
}
