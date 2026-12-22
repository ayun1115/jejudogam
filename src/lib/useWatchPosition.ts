"use client";

import { useEffect, useState } from "react";
import type { Fix } from "./location";

/** 위치를 계속 받아요. 꺼지거나 화면을 떠나면 바로 멈춰요. 값은 이 휴대폰 안에서만 써요. */
export function useWatchPosition(enabled: boolean): { fix: Fix | null; failed: boolean } {
  const [fix, setFix] = useState<Fix | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled || !("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setFailed(false);
        setFix({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracyM: p.coords.accuracy,
          timestampMs: p.timestamp,
        });
      },
      () => setFailed(true),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled]);

  return { fix, failed };
}
