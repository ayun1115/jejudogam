"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useDexApi } from "@/components/dex/useDexApi";
import { StateView } from "@/components/StateView";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PhotoImage } from "@/components/ui/PhotoImage";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { badgeStates, recentFinds, regionProgress, type BadgeState } from "@/lib/achievements";
import { cx } from "@/lib/cx";
import type { DexEntry } from "@/lib/dex";

const RECENT_LIMIT = 5;
const pickEntries = (json: Record<string, unknown>) => json.entries as DexEntry[];
const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });

/** 업적: 지역별 완성률, 배지, 최근 수집 기록 */
export function Achievements() {
  const { state, retry } = useDexApi("/api/dex", pickEntries);

  if (state.kind === "loading") return <StateView kind="loading" title="업적을 불러오는 중이에요" />;
  if (state.kind !== "ready") {
    return (
      <StateView
        kind={state.offline ? "offline" : "error"}
        title={state.offline ? "오프라인이에요" : "업적을 불러오지 못했어요"}
        description={state.message}
        action={<Button onClick={retry}>다시 시도</Button>}
      />
    );
  }

  const entries = state.data;
  if (entries.length === 0) return <StateView kind="empty" title="아직 도감에 등록된 돌하르방이 없어요" />;
  const badges = badgeStates(entries);
  const recent = recentFinds(entries, RECENT_LIMIT);

  return (
    <div className="space-y-8">
      <section aria-labelledby="regions">
        <h2 id="regions" className="mb-3 text-heading font-extrabold text-basalt">지역별 완성률</h2>
        <Card className="space-y-5">
          {regionProgress(entries).map((r) => (
            <ProgressBar key={r.region} value={r.found} max={r.total} label={r.region} />
          ))}
        </Card>
      </section>

      <section aria-labelledby="badges">
        <h2 id="badges" className="mb-3 text-heading font-extrabold text-basalt">
          배지 <span className="text-text-soft">{badges.filter((b) => b.earned).length}/{badges.length}</span>
        </h2>
        <ul className="grid grid-cols-2 gap-3">
          {badges.map((b) => (
            <BadgeCard key={b.id} badge={b} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="recent">
        <h2 id="recent" className="mb-3 text-heading font-extrabold text-basalt">최근 수집 기록</h2>
        {recent.length === 0 ? (
          <Card className="text-label text-text-soft">아직 찾은 돌하르방이 없어요. 지도에서 가까운 곳부터 찾아보세요.</Card>
        ) : (
          <ul className="space-y-3" data-testid="recent">
            {recent.map((e) => (
              <li key={e.id}>
                <Link href={`/card?id=${encodeURIComponent(e.id)}`} className="tap flex items-center gap-4 rounded-card bg-surface p-3 shadow-soft">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-button bg-muted">
                    <PhotoImage src={e.photoUrl} alt="" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-label text-basalt">{e.name}</b>
                    <span className="text-caption text-text-soft">
                      {e.region} · {dateText(e.collectedAt)}
                      {e.isDemo && " · 데모"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function BadgeCard({ badge: b }: { badge: BadgeState }) {
  // 그림 모양대로 색을 오려내요: 받으면 진하게, 아직이면 연하게
  const art = `url(/badges/${b.art}.svg) center / contain no-repeat`;
  return (
    <li
      data-testid={`badge-${b.id}`}
      data-earned={b.earned}
      className="flex flex-col items-center rounded-card bg-surface px-3 py-5 text-center shadow-soft"
    >
      <span aria-hidden className={cx("relative mb-3 flex size-28 items-center justify-center rounded-full", b.earned ? "bg-persimmon-soft" : "bg-muted")}>
        <span data-testid="badge-art" className={cx("size-20", b.earned ? "bg-basalt" : "bg-text-soft/45")} style={{ mask: art, WebkitMask: art }} />
        {!b.earned && (
          <span className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full bg-surface text-text-soft shadow-soft">
            <Lock size={16} strokeWidth={2.4} />
          </span>
        )}
      </span>
      <b className={cx("text-label", b.earned ? "text-basalt" : "text-text-soft")}>{b.title}</b>
      <span className="mt-1 text-caption text-text-soft">{b.desc}</span>
      <span className={cx("mt-2 text-caption font-bold", b.earned ? "text-persimmon-deep" : "text-text-soft")}>
        {b.earned ? "받았어요" : `${b.now}/${b.goal}`}
      </span>
    </li>
  );
}
