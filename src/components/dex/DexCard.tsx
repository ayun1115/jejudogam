"use client";

import Link from "next/link";
import { Camera, Map as MapIcon } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { StateView } from "@/components/StateView";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Chip";
import { MysteryHarubang } from "@/components/ui/Harubang";
import { PhotoImage } from "@/components/ui/PhotoImage";
import type { DexDetail } from "@/lib/dex";
import { hintTexts } from "@/lib/hints";
import { FeatureHint } from "./FeatureHint";
import { AliasEditor } from "./AliasEditor";
import { ShareCard } from "./ShareCard";
import { useDexApi } from "./useDexApi";

const pickDetail = (json: Record<string, unknown>) => json.detail as DexDetail;

const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

/** 정보 한 줄. 아직 조사하지 못한 내용은 비워 두지 않고 그렇다고 알려줘요. */
function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-caption font-bold text-text-soft">{label}</dt>
      <dd className={value ? "mt-1 whitespace-pre-line text-body text-text" : "mt-1 text-body text-text-soft"}>
        {value || "아직 정보가 없어요"}
      </dd>
    </div>
  );
}

/** 도감 상세 카드 */
export function DexCard({ id }: { id: string }) {
  const { state, setState, retry } = useDexApi(`/api/dex/${encodeURIComponent(id)}`, pickDetail);
  const captureHref = `/capture?id=${encodeURIComponent(id)}`;

  if (state.kind === "loading") {
    return (
      <>
        <BackLink />
        <StateView kind="loading" title="카드를 불러오는 중이에요" />
      </>
    );
  }
  if (state.kind === "error") {
    return (
      <>
        <BackLink />
        <StateView
          kind={state.offline ? "offline" : "error"}
          title={state.offline ? "오프라인이에요" : "카드를 불러오지 못했어요"}
          description={state.message}
          action={<Button onClick={retry}>다시 시도</Button>}
        />
      </>
    );
  }

  const d = state.data;

  if (!d.found) {
    return (
      <>
        <BackLink />
        <div className="space-y-4">
          <Card className="flex flex-col items-center gap-4 py-8 text-center">
            <p className="text-label font-bold text-text-soft">No. {d.no}</p>
            <MysteryHarubang kind={d.silhouette} className="w-36" />
            <h1 className="text-title font-extrabold text-text-soft">???</h1>
            <div className="flex flex-wrap justify-center gap-2">
              <Badge>{d.region}</Badge>
              {hintTexts(d.hints).map((h) => (
                <Badge key={h}>{h}</Badge>
              ))}
            </div>
            {d.hints?.feature && <FeatureHint text={d.hints.feature} />}
            <p className="text-label text-text">특징을 보고 찾아가 카메라로 찍으면 이름과 위치가 열려요.</p>
          </Card>
          <Link href={`/map?id=${encodeURIComponent(d.id)}`} className={buttonClass("primary", "lg", true)}>
            <MapIcon aria-hidden size={20} strokeWidth={2.4} />
            지도에서 찾기
          </Link>
        </div>
      </>
    );
  }

  const shownName = d.alias ?? d.baseName;
  return (
    <>
      <BackLink />
      <div className="space-y-4">
        <Card className="overflow-hidden p-0!">
          <div className="relative aspect-[4/5] bg-muted">
            <PhotoImage src={d.photoUrl} alt={`내가 찍은 ${shownName}`} failText="사진을 불러오지 못했어요" />
          </div>
          <div className="space-y-3 p-5">
            <div>
              <p className="text-label font-bold text-text-soft">No. {d.no}</p>
              <h1 className="break-words text-display font-extrabold text-basalt">{shownName}</h1>
              {d.alias && <p className="mt-1 text-label text-text-soft">원래 이름: {d.baseName}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>{d.region}</Badge>
              {hintTexts(d.hints).map((h) => (
                <Badge key={h}>{h}</Badge>
              ))}
              <Badge tone="found">수집 완료</Badge>
              {d.isDemo && <Badge tone="demo">데모</Badge>}
            </div>
          </div>
        </Card>

        {d.photoUrl && <ShareCard photoUrl={d.photoUrl} no={d.no} name={shownName} />}
        <AliasEditor
          id={d.id}
          alias={d.alias}
          baseName={d.baseName}
          onSaved={(alias) => setState({ kind: "ready", data: { ...d, alias } })}
        />
        <div>
          <Link href={captureHref} className={buttonClass("secondary", "md", true)}>
            <Camera aria-hidden size={18} strokeWidth={2.4} />
            사진 바꾸기
          </Link>
          <p className="mt-2 text-center text-caption text-text-soft">
            돌하르방 앞에서 다시 찍어야 바꿀 수 있어요. 예전 사진은 지워져요.
          </p>
        </div>

        <Card>
          <dl className="space-y-5">
            {d.officialName && <Info label="정식 명칭" value={d.officialName} />}
            {d.commonName !== d.baseName && <Info label="많이 불리는 이름" value={d.commonName} />}
            <Info label="위치" value={d.locationDesc} />
            <Info label="특징" value={d.features} />
            {d.description && <Info label="설명" value={d.description} />}
            <Info label="처음 등록한 날" value={dateText(d.collectedAt)} />
            <Info label="데이터 출처" value={d.sourceText} />
          </dl>
        </Card>
      </div>
    </>
  );
}
