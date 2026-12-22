// "브라우저 데이터를 지우면 도감을 다시 볼 수 없어요" 안내를 보여줬는지: 이 기기에만 적어 둬요
import { getBrowserSupabase } from "./supabase/browser";

const KEY = "jejudogam.saveNoteSeen";

/** 첫 수집 뒤에 딱 한 번만 true. 구글로 로그인했으면 도감이 계정에 남으니 보여주지 않아요. */
export async function takeSaveNote(): Promise<boolean> {
  if (window.localStorage.getItem(KEY) === "yes") return false;
  const { data } = (await getBrowserSupabase()?.auth.getSession()) ?? { data: { session: null } };
  if (data.session && !data.session.user.is_anonymous) return false;
  window.localStorage.setItem(KEY, "yes");
  return true;
}
