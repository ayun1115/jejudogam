"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { headingFrom, type OrientationLike } from "./heading";

export type HeadingState = "off" | "on" | "denied" | "unsupported";

type IosOrientation = { requestPermission?: () => Promise<"granted" | "denied"> };

/**
 * 휴대폰이 보는 방향. 1초에 수십 번 바뀌어서, 화면을 다시 그리지 않도록 ref 로 전해요.
 * 아이폰은 사용자가 버튼을 눌렀을 때만 권한을 물을 수 있어서, turnOn 은 꼭 버튼에서 불러요.
 */
export function useHeading(onChange: () => void) {
  const headingRef = useRef<number | null>(null);
  const [state, setState] = useState<HeadingState>("off");

  const turnOn = useCallback(async () => {
    if (typeof DeviceOrientationEvent === "undefined") return setState("unsupported");
    const ask = (DeviceOrientationEvent as unknown as IosOrientation).requestPermission;
    if (!ask) return setState("on");
    try {
      setState((await ask.call(DeviceOrientationEvent)) === "granted" ? "on" : "denied");
    } catch {
      setState("denied");
    }
  }, []);

  const turnOff = useCallback(() => {
    headingRef.current = null;
    setState("off");
  }, []);

  useEffect(() => {
    if (state !== "on") return;
    const handle = (e: Event) => {
      const h = headingFrom(e as unknown as OrientationLike, window.screen.orientation?.angle ?? 0);
      if (h === null) return;
      headingRef.current = h;
      onChange();
    };
    // 안드로이드 크롬은 북쪽 기준 값을 별도 이름으로 줘요
    window.addEventListener("deviceorientationabsolute", handle);
    window.addEventListener("deviceorientation", handle);
    // 방향 센서가 없는 기기: 잠시 기다려도 값이 없으면 알려줘요
    const timer = window.setTimeout(() => {
      if (headingRef.current === null) setState("unsupported");
    }, 3000);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("deviceorientationabsolute", handle);
      window.removeEventListener("deviceorientation", handle);
    };
  }, [state, onChange]);

  return { headingRef, state, turnOn, turnOff };
}
