"use client";

import { useState } from "react";
import { HarubangBook } from "@/components/Logo";
import { PageHeader } from "@/components/PageHeader";
import { StateView } from "@/components/StateView";
import { StoryCard } from "@/components/story/StoryCard";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { DexSlot } from "@/components/ui/DexSlot";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { DexEntry } from "@/lib/dex";
import { brand } from "@/lib/tokens";
import { useDexApi } from "./useDexApi";

const ALL = "전체";
const pickEntries = (json: Record<string, unknown>) => json.entries as DexEntry[];

/** 도감 화면: 제목, 하르방 이야기, 칸 목록 */
export function DexBook() {
  return (
    <>
      <PageHeader title={brand.name} sub={brand.slogan} left={<HarubangBook />} />
      <StoryCard />
      <DexSlots />
    </>
  );
}

/** 진행도, 지역 필터, 칸 목록 */
function DexSlots() {
  const { state, retry } = useDexApi("/api/dex", pickEntries);
  const [region, setRegion] = useState(ALL);

  if (state.kind !== "ready") {
    if (state.kind === "loading") return <StateView kind="loading" title="도감을 불러오는 중이에요" />;
    return (
      <StateView
        kind={state.offline ? "offline" : "error"}
        title={state.offline ? "오프라인이에요" : "도감을 불러오지 못했어요"}
        description={state.message}
        action={<Button onClick={retry}>다시 시도</Button>}
      />
    );
  }

  const entries = state.data;
  const regions = [ALL, ...new Set(entries.map((e) => e.region))];
  const selected = regions.includes(region) ? region : ALL;
  const shown = selected === ALL ? entries : entries.filter((e) => e.region === selected);
  const found = shown.filter((e) => e.found).length;

  if (entries.length === 0) {
    return (
      <StateView
        kind="empty"
        title="아직 도감에 등록된 돌하르방이 없어요"
        description="돌하르방 데이터를 넣으면 여기에 ??? 칸이 나타나요."
      />
    );
  }

  return (
    <>
      <div className="space-y-5">
        <div data-testid="progress">
          <ProgressBar value={found} max={shown.length} />
        </div>
        {regions.length > 2 && (
          <div role="group" aria-label="지역 고르기" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1">
            {regions.map((r) => (
              <Chip key={r} selected={selected === r} onClick={() => setRegion(r)}>
                {r}
              </Chip>
            ))}
          </div>
        )}
        <ul className="grid grid-cols-3 gap-3">
          {shown.map((e) => (
            <li key={e.id}>
              <DexSlot
                no={e.no}
                href={`/card?id=${encodeURIComponent(e.id)}`}
                {...(e.found ? { name: e.name, photoSrc: e.photoUrl } : { silhouette: e.silhouette })}
              />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
