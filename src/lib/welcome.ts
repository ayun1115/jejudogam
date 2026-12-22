"use client";

import { useSyncExternalStore } from "react";

// 처음 안내를 봤는지: 이 기기(브라우저)에만 저장해요
const KEY = "jejudogam.welcomeSeen";
const EVENT = "jejudogam:welcome-change";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** 안내를 봤다고 적거나(true), 다시 볼 수 있게 지워요(false) */
export function setWelcomeSeen(seen: boolean) {
  if (seen) window.localStorage.setItem(KEY, "yes");
  else window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function useWelcomeSeen(): boolean {
  return useSyncExternalStore(subscribe, () => window.localStorage.getItem(KEY) === "yes", () => true);
}
