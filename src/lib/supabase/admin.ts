// 서버 전용 Supabase 연결 (비밀 키). 브라우저 코드에서 import 하면 안 돼요.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "../env";

let admin: SupabaseClient | null = null;

export function getAdminSupabase(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!publicEnv.supabaseUrl || !key) throw new Error("Supabase 서버 설정이 비어 있어요.");
  admin ??= createClient(publicEnv.supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

/** 요청의 Authorization: Bearer <토큰> 으로 사용자를 확인해요 */
export async function getRequestUser(request: Request): Promise<{ id: string; isAnonymous: boolean } | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const { data, error } = await getAdminSupabase().auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, isAnonymous: Boolean(data.user.is_anonymous) };
}

/** 서버 비밀 값 (촬영 토큰 서명에도 사용) */
export function getServerSecret(): string {
  const s = process.env.HINT_SALT;
  if (!s) throw new Error("HINT_SALT가 비어 있어요.");
  return s;
}
