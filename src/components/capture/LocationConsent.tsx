"use client";

import { MapPin, Settings } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { CAPTURE_RADIUS_M } from "@/lib/constants";
import type { LocationState } from "@/lib/location";

/** 위치 동의 카드: 도감 등록 전에 꼭 거쳐요. 구경(도감·지도)은 동의 없이도 돼요. */
export function LocationConsent({
  state,
  onConsent,
  purpose = "capture",
}: {
  state: LocationState;
  onConsent: () => Promise<boolean>;
  /** 어디에서 묻는지: 도감 등록 또는 지도 */
  purpose?: "capture" | "map";
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (state === "unsupported") {
    return (
      <Notice tone="error" title="이 기기에서는 위치를 쓸 수 없어요">
        위치를 확인할 수 없어서 도감에 등록할 수 없어요. 다른 브라우저나 휴대폰에서 열어주세요.
      </Notice>
    );
  }

  if (state === "denied") {
    return (
      <div className="space-y-3" data-testid="location-denied">
        <Notice tone="error" title={purpose === "map" ? "위치 권한이 꺼져 있어요" : "위치 권한이 꺼져 있어서 등록할 수 없어요"}>
          {purpose === "map" ? "내 위치와 거리를 보여드릴 수 없어요." : "현장에 있는지 확인해야 도감을 채울 수 있어요."} 도감과 지도 구경은 그대로 할 수 있어요.
        </Notice>
        <Card className="flex gap-3 text-label text-text">
          <Settings aria-hidden size={20} strokeWidth={2.4} className="mt-0.5 shrink-0 text-basalt" />
          <div className="space-y-1.5">
            <p>휴대폰: 설정 → 브라우저(사파리·크롬) → 위치를 &lsquo;허용&rsquo;으로 바꿔주세요.</p>
            <p>컴퓨터: 주소창 왼쪽 아이콘 → 위치를 &lsquo;허용&rsquo;으로 바꿔주세요.</p>
            <p>바꾼 뒤 이 화면을 새로고침해주세요.</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <Card className="space-y-4" data-testid="location-consent">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-muted text-basalt">
          <MapPin aria-hidden size={22} strokeWidth={2.4} />
        </span>
        <h2 className="text-heading font-extrabold text-basalt">위치 사용에 동의해주세요</h2>
      </div>
      <ul className="list-disc space-y-1.5 pl-5 text-label text-text marker:text-line">
        {purpose === "map" && <li>지도에서 내 위치와 거리는 이 기기 안에서만 계산하고 서버로 보내지 않아요.</li>}
        <li>사진을 찍는 순간, 돌하르방에서 {CAPTURE_RADIUS_M}m 안에 있는지 서버가 확인해요.</li>
        <li>확인이 끝나면 내 위치는 버리고, 결과(성공/실패)만 남겨요.</li>
        <li>동의하지 않아도 도감과 지도 구경은 할 수 있어요. 등록만 막혀요.</li>
      </ul>
      <Button
        full
        size="lg"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          setFailed(!(await onConsent()));
          setBusy(false);
        }}
      >
        {busy ? "위치 확인 중이에요" : "동의하고 위치 켜기"}
      </Button>
      {failed && (
        <Notice tone="error" title="위치를 받지 못했어요">
          휴대폰이나 컴퓨터 설정에서 위치가 켜져 있는지 확인하고 다시 눌러주세요.
        </Notice>
      )}
    </Card>
  );
}
