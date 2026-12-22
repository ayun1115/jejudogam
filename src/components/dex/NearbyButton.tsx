"use client";

import { Navigation, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LocationConsent } from "@/components/capture/LocationConsent";
import { Button } from "@/components/ui/Button";
import { useDemoMode } from "@/lib/demo";
import { useLocationPermission } from "@/lib/location";

/** 가까운 하르방 찾기: 지도로 가요. 위치 동의가 없으면 동의 안내를 먼저 보여줘요. */
export function NearbyButton() {
  const router = useRouter();
  const demo = useDemoMode();
  const location = useLocationPermission();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const ask = () => {
    setOpen(true);
    ref.current?.showModal();
  };
  const goToMap = () => {
    ref.current?.close();
    router.push("/map");
  };
  const ready = demo || location.state === "granted" || location.state === "unknown";

  return (
    <>
      <Button full size="lg" icon={<Navigation aria-hidden size={20} strokeWidth={2.4} />} onClick={() => (ready ? goToMap() : ask())}>
        가까운 하르방 찾기
      </Button>
      <dialog
        ref={ref}
        aria-label="위치 동의 안내"
        onClose={() => setOpen(false)}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[440px] overflow-y-auto break-keep rounded-card bg-ivory p-4 text-text backdrop:bg-basalt/60"
      >
        <div className="mb-2 flex items-center justify-between pl-1">
          <p className="text-label font-bold text-basalt">가까운 순서로 보려면 위치가 필요해요</p>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="tap flex items-center justify-center text-text-soft">
            <X aria-hidden size={20} strokeWidth={2.4} />
          </button>
        </div>
        {open && <LocationConsent
          state={location.state}
          purpose="map"
          onConsent={async () => {
            const ok = await location.requestConsent();
            if (ok) goToMap();
            return ok;
          }}
        />}
        <Button full variant="ghost" className="mt-2" onClick={goToMap}>
          위치 없이 지도 보기
        </Button>
      </dialog>
    </>
  );
}
