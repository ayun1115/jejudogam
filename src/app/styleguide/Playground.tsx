"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { DexSlot } from "@/components/ui/DexSlot";
import { Toggle } from "@/components/ui/Toggle";

const REGIONS = ["전체", "예시 지역 A", "예시 지역 B", "예시 지역 C"];

/** 스타일가이드에서 눌러볼 수 있는 부품들 */
export function StyleguidePlayground({ part }: { part: "chips" | "toggle" | "slot" | "replay" }) {
  const [region, setRegion] = useState(REGIONS[0]);
  const [on, setOn] = useState(true);
  const [key, setKey] = useState(0);

  if (part === "chips")
    return (
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {REGIONS.map((r) => (
          <Chip key={r} selected={region === r} onClick={() => setRegion(r)}>
            {r}
          </Chip>
        ))}
      </div>
    );

  if (part === "toggle")
    return <Toggle label="토글 예시" description="켜기/끄기 스위치" checked={on} onChange={setOn} />;

  if (part === "slot")
    return <DexSlot key={`s${key}`} no="003" name="방금 채움" photoSrc="/examples/example-photo.svg" justFilled />;

  return (
    <Button
      variant="secondary"
      onClick={() => {
        setKey((k) => k + 1);
        document.querySelectorAll<HTMLElement>(".animate-stamp, .animate-pop-in").forEach((el) => {
          el.style.animation = "none";
          void el.offsetWidth;
          el.style.animation = "";
        });
      }}
      icon={<RotateCw aria-hidden size={18} strokeWidth={2.4} />}
    >
      다시 보기
    </Button>
  );
}
