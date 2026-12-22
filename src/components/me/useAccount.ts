"use client";

// 로그인 상태와 구글 로그인 (브라우저)
import { useCallback, useEffect, useState } from "react";
import { publicEnv } from "@/lib/env";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/** none = 아직 아무 기록도 없음, anonymous = 로그인 없이 쓰는 중, google = 구글로 로그인함 */
export type Account = { kind: "loading" } | { kind: "none" } | { kind: "anonymous" } | { kind: "google"; email: string | null };

const MERGE_KEY = "jejudogam.mergeFrom";

/** 구글 로그인이 Supabase에서 켜져 있는지. 확인하지 못하면 꺼진 것으로 봐요. */
async function isGoogleOn(): Promise<boolean> {
  try {
    const res = await fetch(`${publicEnv.supabaseUrl}/auth/v1/settings`, { headers: { apikey: publicEnv.supabaseAnonKey } });
    return (await res.json()).external?.google === true;
  } catch {
    return false;
  }
}

/** 구글에서 돌아올 때 주소에 붙어 오는 오류를 읽어요 */
function readAuthError(): string | null {
  const all = new URLSearchParams(window.location.search);
  new URLSearchParams(window.location.hash.slice(1)).forEach((v, k) => all.set(k, v));
  return all.get("error_code") ?? all.get("error");
}

export function useAccount() {
  const [account, setAccount] = useState<Account>({ kind: "loading" });
  const [googleOn, setGoogleOn] = useState<boolean | null>(null);
  /** 이 구글 계정에 이미 도감이 있어서, 합칠지 물어봐야 하는 상태 */
  const [askMerge, setAskMerge] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    const code = readAuthError();
    const sb = getBrowserSupabase();
    void (async () => {
      if (!sb) return setAccount({ kind: "none" });
      const { data } = await sb.auth.getSession(); // 구글에서 돌아온 경우 여기서 로그인이 끝나요
      if (!alive) return;
      if (code) window.history.replaceState(null, "", window.location.pathname); // 주소창 치우기
      const s = data.session;
      setAccount(!s ? { kind: "none" } : s.user.is_anonymous ? { kind: "anonymous" } : { kind: "google", email: s.user.email ?? null });
      if (code === "identity_already_exists") setAskMerge(true);
      else if (code) setMessage({ tone: "error", text: code === "access_denied" ? "구글 로그인을 취소했어요." : "구글 로그인을 마치지 못했어요. 다시 시도해주세요." });

      const fromToken = window.sessionStorage.getItem(MERGE_KEY);
      if (fromToken && s && !s.user.is_anonymous) {
        try {
          const res = await fetch("/api/me/merge", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${s.access_token}` },
            body: JSON.stringify({ fromToken }),
          });
          const json = await res.json();
          if (json.ok) window.sessionStorage.removeItem(MERGE_KEY);
          if (alive) setMessage(json.ok ? { tone: "info", text: `도감을 합쳤어요. ${json.moved}개를 옮겨 왔어요.` } : { tone: "error", text: json.message });
        } catch {
          if (alive) setMessage({ tone: "error", text: "도감을 아직 옮기지 못했어요. 인터넷을 확인하고 새로고침하면 이어서 옮겨요." });
        }
      }
    })();
    void isGoogleOn().then((on) => alive && setGoogleOn(on));
    return () => {
      alive = false;
    };
  }, []);

  /** 구글로 로그인. 지금 도감이 있으면 그 도감에 구글 계정을 묶어요(기록은 그대로). */
  const login = useCallback(async () => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    setMessage(null);
    const options = { redirectTo: `${window.location.origin}/me` };
    const { data } = await sb.auth.getSession();
    const { error } = data.session?.user.is_anonymous
      ? await sb.auth.linkIdentity({ provider: "google", options })
      : await sb.auth.signInWithOAuth({ provider: "google", options });
    if (error) setMessage({ tone: "error", text: "구글 로그인을 열지 못했어요. 잠시 후 다시 시도해주세요." });
  }, []);

  /** 이미 있던 구글 계정으로 들어가고, 지금 도감은 그 계정으로 옮겨요 */
  const loginAndMerge = useCallback(async () => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    // 로그인하는 동안 끊기지 않게 새 표를 받아서, 돌아온 뒤 옮길 때 한 번만 써요
    const { data } = await sb.auth.refreshSession();
    // 표가 없으면 옮길 수 없으니, 지금 도감을 잃지 않게 로그인하지 않고 멈춰요
    if (!data.session) return setMessage({ tone: "error", text: "지금 도감을 확인하지 못했어요. 잠시 후 다시 시도해주세요." });
    window.sessionStorage.setItem(MERGE_KEY, data.session.access_token);
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/me` } });
    if (error) setMessage({ tone: "error", text: "구글 로그인을 열지 못했어요. 잠시 후 다시 시도해주세요." });
  }, []);

  /** 이 기기에서만 로그아웃. 도감은 구글 계정에 남아 있어요. */
  const logout = useCallback(async () => {
    await getBrowserSupabase()?.auth.signOut({ scope: "local" });
    setAccount({ kind: "none" });
    setMessage({ tone: "info", text: "로그아웃했어요. 다시 로그인하면 도감이 그대로 있어요." });
  }, []);

  return { account, setAccount, googleOn, askMerge, setAskMerge, message, login, loginAndMerge, logout };
}
