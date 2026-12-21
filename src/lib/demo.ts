"use client";

import { useSyncExternalStore } from "react";

// 데모 위치 모드: 이 기기(브라우저)에만 저장되는 켜기/끄기 값
const KEY = "jejudogam.demoMode";
const EVENT = "jejudogam:demo-change";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

const read = () => window.localStorage.getItem(KEY) === "on";

export function setDemoMode(on: boolean) {
  window.localStorage.setItem(KEY, on ? "on" : "off");
  window.dispatchEvent(new Event(EVENT));
}

/** 데모 모드가 켜져 있는지 (화면이 바뀌면 자동으로 다시 그려져요) */
export function useDemoMode(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
