// 내 계정: 탈퇴(전부 지우기)와 도감 합치기 — 서버에서만 사용해요.
import { getAdminSupabase } from "@/lib/supabase/admin";

const BUCKET = "capture-photos";

export type MergeRow = { id: number; dolharubang_id: string; collected_at: string; photo_path: string | null };

/**
 * 두 도감을 합칠 때 무엇을 옮기고 무엇을 지울지 정해요.
 * 같은 돌하르방이 양쪽에 있으면 먼저 채운 기록을 남겨요.
 */
export function planMerge(from: readonly MergeRow[], to: readonly MergeRow[]): { move: MergeRow[]; drop: MergeRow[] } {
  const mine = new Map(to.map((r) => [r.dolharubang_id, r]));
  const move: MergeRow[] = [];
  const drop: MergeRow[] = [];
  for (const r of from) {
    const other = mine.get(r.dolharubang_id);
    if (!other) move.push(r);
    else if (Date.parse(r.collected_at) < Date.parse(other.collected_at)) {
      drop.push(other);
      move.push(r);
    } else drop.push(r);
  }
  return { move, drop };
}

/** 이 사람의 도감 사진을 모두 지워요 */
async function removePhotos(userId: string): Promise<boolean> {
  const bucket = getAdminSupabase().storage.from(BUCKET);
  for (let round = 0; round < 20; round++) {
    const { data, error } = await bucket.list(userId, { limit: 100 });
    if (error) return false;
    if (data.length === 0) return true;
    const removed = await bucket.remove(data.map((f) => `${userId}/${f.name}`));
    if (removed.error) return false;
  }
  return false;
}

/**
 * 탈퇴: 사진 → 수집 기록·별명 → 닉네임 → 계정 순서로 실제로 지워요.
 * 중간에 실패하면 계정이 남아서 다시 시도할 수 있어요.
 */
export async function deleteAccount(userId: string): Promise<boolean> {
  const sb = getAdminSupabase();
  if (!(await removePhotos(userId))) return false;
  for (const table of ["collections", "profiles", "report_quota"]) {
    const { error } = await sb.from(table).delete().eq("user_id", userId);
    if (error) return false;
  }
  const { error } = await sb.auth.admin.deleteUser(userId);
  return !error;
}

/** 로그인 없이 모은 도감(from)을 로그인한 계정(to)으로 옮기고, 빈 익명 계정은 지워요 */
export async function mergeAccounts(from: string, to: string): Promise<{ moved: number } | null> {
  const sb = getAdminSupabase();
  const read = (id: string) => sb.from("collections").select("id, dolharubang_id, collected_at, photo_path").eq("user_id", id);
  const [a, b] = await Promise.all([read(from), read(to)]);
  if (a.error || b.error) return null;

  const { move, drop } = planMerge(a.data, b.data);
  for (const r of drop) {
    const { error } = await sb.from("collections").delete().eq("id", r.id);
    if (error) return null;
    if (r.photo_path) await sb.storage.from(BUCKET).remove([r.photo_path]);
  }
  for (const r of move) {
    // 사진도 새 계정 폴더로 옮겨요 (탈퇴할 때 폴더째 지울 수 있게)
    const path = r.photo_path?.replace(from, to) ?? null;
    if (r.photo_path && path) {
      const { error } = await sb.storage.from(BUCKET).move(r.photo_path, path);
      if (error) return null;
    }
    const { error } = await sb.from("collections").update({ user_id: to, photo_path: path }).eq("id", r.id);
    if (error) {
      if (r.photo_path && path) await sb.storage.from(BUCKET).move(path, r.photo_path);
      return null;
    }
  }
  await deleteAccount(from);
  return { moved: move.length };
}
