"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}

/** 인터넷이 끊기면 보이는 안내 */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="flex items-center gap-2 bg-text px-4 py-2.5 text-label text-ivory">
      <WifiOff aria-hidden size={16} strokeWidth={2.4} className="shrink-0" />
      오프라인이에요. 저장된 도감만 볼 수 있고, 사진 올리기와 제보는 연결되면 할 수 있어요.
    </div>
  );
}
