"use client";

// 위치 동의와 현재 위치 받기 (브라우저)
import { useCallback, useEffect, useState } from "react";

const CONSENT_KEY = "jejudogam.locationConsent";

export type LocationState = "unknown" | "needs-consent" | "granted" | "denied" | "unsupported";

export type Fix = { lat: number; lng: number; accuracyM: number; timestampMs: number };

function toFix(p: GeolocationPosition): Fix {
  return { lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy, timestampMs: p.timestamp };
}

/** 지금 위치를 새로 한 번 받아요 (예전 값 재사용 안 함) */
export function getFreshFix(timeoutMs = 15000, precise = true): Promise<Fix> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition((p) => resolve(toFix(p)), reject, {
      enableHighAccuracy: precise,
      maximumAge: 0,
      timeout: timeoutMs,
    });
  });
}

export function revokeLocationConsent() {
  window.localStorage.removeItem(CONSENT_KEY);
}

/** 앱 안 동의 + 브라우저 권한 상태를 함께 봐요 */
export function useLocationPermission() {
  const [state, setState] = useState<LocationState>("unknown");

  const refresh = useCallback(async () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return setState("unsupported");
    let browser: PermissionState | "unknown" = "unknown";
    try {
      browser = (await navigator.permissions.query({ name: "geolocation" })).state;
    } catch {
      // 아이폰 일부 버전은 권한 상태를 알려주지 않아요
    }
    if (browser === "denied") return setState("denied");
    const consented = window.localStorage.getItem(CONSENT_KEY) === "yes";
    setState(consented ? "granted" : "needs-consent");
  }, []);

  useEffect(() => {
    // 처음 한 번 상태를 읽어요
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 권한은 화면이 뜬 뒤에만 읽을 수 있어요
    void refresh();
  }, [refresh]);

  /** 동의 버튼: 브라우저 권한 창을 띄우고, 위치를 받으면 동의 완료 */
  const requestConsent = useCallback(async (): Promise<boolean> => {
    try {
      // GPS가 없는 컴퓨터는 정밀 위치를 못 줄 때가 있어서, 대략적인 위치로 한 번 더 물어봐요
      await getFreshFix(10_000).catch((e: GeolocationPositionError) => {
        if (e?.code === 1) throw e;
        return getFreshFix(10_000, false);
      });
      window.localStorage.setItem(CONSENT_KEY, "yes");
      setState("granted");
      return true;
    } catch (e) {
      const code = (e as GeolocationPositionError)?.code;
      setState(code === 1 ? "denied" : "needs-consent");
      return false;
    }
  }, []);

  return { state, refresh, requestConsent };
}
