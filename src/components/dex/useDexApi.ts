"use client";

import { useCallback, useEffect, useState } from "react";
import { getExistingAccessToken } from "@/lib/supabase/browser";

export type LoadState<T> =
  | { kind: "loading" }
  | { kind: "ready"; data: T }
  | { kind: "error"; message: string; offline: boolean };

/** 도감 API를 읽어요. 로그인 정보가 없으면 없는 채로 물어봐요(구경 모드). */
export function useDexApi<T>(url: string, pick: (json: Record<string, unknown>) => T) {
  const [state, setState] = useState<LoadState<T>>({ kind: "loading" });
  const [round, setRound] = useState(0);

  // 다른 화면에서 돌아오면 이 부분이 다시 실행돼서, 방금 채운 칸이 바로 보여요
  useEffect(() => {
    let alive = true;
    void (async () => {
      let next: LoadState<T>;
      try {
        const token = await getExistingAccessToken();
        const res = await fetch(url, { headers: token ? { authorization: `Bearer ${token}` } : {} });
        const json = await res.json();
        next = json.ok
          ? { kind: "ready", data: pick(json) }
          : { kind: "error", message: json.message ?? "잠시 후 다시 시도해주세요.", offline: false };
      } catch {
        next = { kind: "error", message: "인터넷 연결을 확인하고 다시 시도해주세요.", offline: !navigator.onLine };
      }
      if (!alive) return;
      // 이미 보이는 내용이 있으면, 새로고침에 실패해도 지우지 않아요
      setState((prev) => (next.kind === "error" && prev.kind === "ready" ? prev : next));
    })();
    return () => {
      alive = false;
    };
  }, [url, pick, round]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    setRound((r) => r + 1);
  }, []);

  return { state, setState, retry };
}
