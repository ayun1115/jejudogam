"use client";

import Link from "next/link";
import { Camera, Compass, LocateFixed, Map as MapIcon, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LocationConsent } from "@/components/capture/LocationConsent";
import { FeatureHint } from "@/components/dex/FeatureHint";
import { useDexApi } from "@/components/dex/useDexApi";
import { StateView } from "@/components/StateView";
import { LoadingStory } from "@/components/story/LoadingStory";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { HarubangSilhouette, MysteryHarubang } from "@/components/ui/Harubang";
import { Notice } from "@/components/ui/Notice";
import { PhotoImage } from "@/components/ui/PhotoImage";
import { cx } from "@/lib/cx";
import { useDemoMode } from "@/lib/demo";
import { destinationPoint, formatDistance, type LatLng } from "@/lib/geo";
import { useLocationPermission } from "@/lib/location";
import { isInJeju, JEJU_CENTER, ROUGH_ACCURACY_M } from "@/lib/map-config";
import { sortTargets, type MapTarget } from "@/lib/map-targets";
import { useHeading } from "@/lib/useHeading";
import { useWatchPosition } from "@/lib/useWatchPosition";
import { DemoBadge } from "./DemoControls";
import { JejuMap, type JejuMapHandle } from "./JejuMap";

const pickTargets = (json: Record<string, unknown>) => json.targets as MapTarget[];
const NO_TARGETS: MapTarget[] = [];

const nameOf = (t: MapTarget) => (t.found ? t.name : "???");

function distanceText(t: MapTarget, m: number | null) {
  if (m === null) return null;
  if (!t.found && m === 0) return "이 근처";
  // 못 찾은 곳은 넓은 구역까지의 거리라서 대략적이에요
  return t.found ? formatDistance(m) : `약 ${formatDistance(m)}`;
}

/** 지도에서 바로 찍기. 엄지가 닿는 아래 가운데에 크게 둬요. */
function CameraButton({ near }: { near: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-14 z-10 flex flex-col items-center gap-2">
      {near && (
        <p className="animate-fade-in rounded-full bg-surface px-4 py-2 text-label font-extrabold text-basalt shadow-lift">
          이 근처 어딘가에 있어요!
        </p>
      )}
      <Link
        href="/capture"
        aria-label="돌하르방 찍기"
        className="tap pointer-events-auto flex size-18 items-center justify-center rounded-full bg-basalt text-ivory shadow-lift ring-4 ring-surface transition-transform active:scale-95"
      >
        <Camera aria-hidden size={32} strokeWidth={2.2} />
      </Link>
    </div>
  );
}

function Thumb({ target }: { target: MapTarget }) {
  return (
    <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
      {target.found ? <PhotoImage src={target.photoUrl} alt="" /> : <MysteryHarubang kind={target.silhouette} className="w-5" />}
    </span>
  );
}

export function MapView() {
  const { state, retry } = useDexApi("/api/map", pickTargets);
  const targets = state.kind === "ready" ? state.data : NO_TARGETS;

  const demo = useDemoMode();
  const location = useLocationPermission();
  const [askConsent, setAskConsent] = useState(false);
  const { fix, failed } = useWatchPosition(!demo && location.state === "granted");

  // 데모 위치: 첫 번째 못 찾은 곳의 구역 가운데에서 남쪽으로 200m 떨어진 곳에 있는 셈 쳐요
  const me = useMemo<LatLng | null>(() => {
    if (!demo) return fix;
    const first = targets.find((t) => !t.found) ?? targets[0];
    return first ? destinationPoint(first.center, Math.PI, 200) : JEJU_CENTER;
  }, [demo, fix, targets]);

  // 제주도 밖에 있으면 지도에는 나를 그리지 않아요 (지도는 제주만 보여줘요)
  const away = me !== null && !isInJeju(me);
  const meOnMap = away ? null : me;

  const mapRef = useRef<JejuMapHandle>(null);
  const headingChanged = useCallback(() => mapRef.current?.headingChanged(), []);
  const heading = useHeading(headingChanged);

  const [mapState, setMapState] = useState<"loading" | "ready" | "failed">("loading");
  const [follow, setFollow] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 대략적인 구역은 힌트만으로 어려울 때 직접 눌러야 보여요
  const [areaId, setAreaId] = useState<string | null>(null);

  const list = useMemo(() => sortTargets(targets, me), [targets, me]);
  const selected = list.find((x) => x.target.id === selectedId) ?? null;

  // 못 찾은 곳의 넓은 구역 안에 들어와 있는지
  const inZone = me !== null && list.some((x) => !x.target.found && x.distanceM === 0);

  function select(t: MapTarget) {
    setSelectedId(t.id);
    if (!t.found) return; // 못 찾은 곳은 특징만 보여주고 지도는 움직이지 않아요
    setFollow(false);
    mapRef.current?.showTarget(t);
  }

  function showArea(t: MapTarget) {
    setAreaId(t.id);
    setFollow(false);
    mapRef.current?.showTarget(t);
  }

  function locate() {
    if (!demo && location.state !== "granted") return setAskConsent(true);
    setSelectedId(null);
    setFollow(true);
    if (heading.state === "off") void heading.turnOn();
  }

  const needsConsent = !demo && location.state !== "granted" && location.state !== "unknown";

  return (
    <div className="space-y-5">
      <Suspense>
        <PickFromQuery onPick={setSelectedId} />
      </Suspense>
      {mapState === "failed" ? (
        <>
          <DemoBadge />
          <Notice tone="error" title="지도를 불러오지 못했어요">
            아래 목록에서 가까운 곳과 거리는 볼 수 있어요. 인터넷 연결을 확인하고 다시 들어와 주세요.
          </Notice>
          <Link href="/capture" className={buttonClass("primary", "lg", true)}>
            <Camera aria-hidden size={20} strokeWidth={2.4} />
            돌하르방 찍기
          </Link>
        </>
      ) : (
        <div className="relative h-[66dvh] min-h-80 overflow-hidden rounded-card bg-muted shadow-soft">
          <JejuMap
            ref={mapRef}
            targets={targets}
            areaId={areaId}
            me={meOnMap}
            follow={follow}
            headingRef={heading.headingRef}
            onSelect={(id) => {
              const t = targets.find((x) => x.id === id);
              if (t) select(t);
            }}
            onUserMove={() => setFollow(false)}
            onReady={() => setMapState("ready")}
            onFail={() => setMapState("failed")}
          />
          <DemoBadge className="absolute left-3 top-3 z-20" />

          {mapState === "loading" && (
            <div
              role="status"
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-muted px-8 text-center"
            >
              <HarubangSilhouette className="w-12 animate-pulse bg-text-soft" />
              <p className="text-body font-extrabold text-basalt">지도를 펼치는 중이에요</p>
              <div className="min-h-15">
                <LoadingStory />
              </div>
            </div>
          )}

          {mapState === "ready" && (
            <div className="absolute right-3 top-3 z-10 space-y-3">
              <button
                type="button"
                onClick={locate}
                aria-pressed={follow && meOnMap !== null}
                aria-label="내 위치 따라가기"
                className={cx(
                  "tap flex size-12 items-center justify-center rounded-full shadow-lift",
                  follow && meOnMap ? "bg-basalt text-ivory" : "bg-surface text-basalt",
                )}
              >
                <LocateFixed aria-hidden size={22} strokeWidth={2.4} />
              </button>
              {meOnMap && heading.state !== "unsupported" && (
                <button
                  type="button"
                  onClick={() => (heading.state === "on" ? heading.turnOff() : (setFollow(true), void heading.turnOn()))}
                  aria-pressed={heading.state === "on"}
                  aria-label="보는 방향으로 지도 돌리기"
                  className={cx(
                    "tap flex size-12 items-center justify-center rounded-full shadow-lift",
                    heading.state === "on" ? "bg-basalt text-ivory" : "bg-surface text-basalt",
                  )}
                >
                  <Compass aria-hidden size={22} strokeWidth={2.4} />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setFollow(false);
                  mapRef.current?.showAll();
                }}
                aria-label="제주 전체 보기"
                className="tap flex size-12 items-center justify-center rounded-full bg-surface text-basalt shadow-lift"
              >
                <MapIcon aria-hidden size={22} strokeWidth={2.4} />
              </button>
            </div>
          )}

          {mapState === "ready" && <CameraButton near={inZone && !selected} />}

          {selected && mapState === "ready" && (
            <div
              data-testid="map-selected"
              className="absolute inset-x-3 bottom-36 z-10 animate-fade-in space-y-3 rounded-card bg-surface p-4 shadow-lift"
            >
              <div className="flex items-center gap-3">
                <Thumb target={selected.target} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body font-extrabold text-basalt">{nameOf(selected.target)}</p>
                  <p className="text-caption text-text-soft">
                    {[`No. ${selected.target.no}`, selected.target.region, distanceText(selected.target, selected.distanceM)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="닫기"
                  onClick={() => setSelectedId(null)}
                  className="tap -mr-2 flex items-center justify-center text-text-soft"
                >
                  <X aria-hidden size={20} strokeWidth={2.4} />
                </button>
              </div>
              {!selected.target.found && selected.target.hints?.feature && <FeatureHint text={selected.target.hints.feature} />}
              {!selected.target.found &&
                (areaId === selected.target.id ? (
                  <p className="text-center text-caption text-text-soft">지도의 넓은 동그라미 안 어딘가에 있어요.</p>
                ) : (
                  <Button full variant="secondary" onClick={() => showArea(selected.target)}>
                    어렵다면, 대략적인 구역 보기
                  </Button>
                ))}
              {selected.target.found && (
                <Link
                  href={`/card?id=${encodeURIComponent(selected.target.id)}`}
                  className={buttonClass("secondary", "md", true)}
                >
                  카드 보기
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {needsConsent &&
        (askConsent || location.state === "denied" ? (
          <LocationConsent state={location.state} onConsent={location.requestConsent} purpose="map" />
        ) : (
          <Card className="flex items-center gap-3">
            <p className="flex-1 text-label text-text">위치를 켜면 가까운 곳부터 거리로 보여드려요.</p>
            <Button onClick={() => setAskConsent(true)}>위치 켜기</Button>
          </Card>
        ))}
      {!demo && location.state === "granted" && failed && !fix && (
        <Notice tone="error" title="위치를 받지 못했어요">
          하늘이 보이는 곳에서 잠시 기다려주세요. 지도와 목록은 그대로 볼 수 있어요.
        </Notice>
      )}
      {away && (
        <Notice title="지금은 제주도 밖에 있어요">지도는 제주도만 보여줘요. 제주에 도착하면 내 위치가 지도에 나타나요.</Notice>
      )}
      {!demo && fix && fix.accuracyM > ROUGH_ACCURACY_M && (
        <Notice title={`대략적인 위치예요 (오차 약 ${formatDistance(fix.accuracyM)})`}>
          컴퓨터에는 GPS가 없어서 실제와 차이가 날 수 있어요. 정확한 거리는 휴대폰에서 확인해주세요.
        </Notice>
      )}
      {(heading.state === "denied" || heading.state === "unsupported") && (
        <Notice title={heading.state === "denied" ? "방향 권한이 꺼져 있어요" : "이 기기에서는 방향을 알 수 없어요"}>
          북쪽이 위인 지도로 보여드려요. 두 손가락으로 돌려 볼 수도 있어요.
        </Notice>
      )}

      {state.kind === "error" ? (
        <StateView
          kind={state.offline ? "offline" : "error"}
          title={state.offline ? "오프라인이에요" : "돌하르방 위치를 불러오지 못했어요"}
          description={state.message}
          action={<Button onClick={retry}>다시 시도</Button>}
        />
      ) : state.kind === "ready" && targets.length === 0 ? (
        <StateView
          kind="empty"
          title="아직 지도에 돌하르방이 없어요"
          description="돌하르방 데이터를 넣으면 여기에 특징 힌트가 나타나요."
        />
      ) : state.kind === "ready" ? (
        <section aria-labelledby="near-title">
          <h2 id="near-title" className="mb-3 text-heading font-extrabold text-basalt">
            {me ? "가까운 순서" : "돌하르방 목록"}
          </h2>
          <ul className="space-y-3">
            {list.map(({ target: t, distanceM }) => (
              <li key={t.id}>
                <Link
                  href={`/card?id=${encodeURIComponent(t.id)}`}
                  onClick={(e) => {
                    // 지도가 있으면 지도에서 보여주고, 없으면 카드로 가요
                    if (mapState !== "ready") return;
                    e.preventDefault();
                    select(t);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="tap flex items-center gap-3 rounded-card bg-surface p-4 shadow-soft active:bg-muted"
                >
                  <Thumb target={t} />
                  <span className="min-w-0 flex-1">
                    <span className={cx("block truncate text-body font-extrabold", t.found ? "text-basalt" : "text-text-soft")}>
                      {nameOf(t)}
                    </span>
                    <span className="block text-caption text-text-soft">
                      No. {t.no} · {t.region}
                    </span>
                    {!t.found && t.hints?.feature && <span className="mt-1 line-clamp-2 block text-caption text-text">{t.hints.feature}</span>}
                  </span>
                  <span className="shrink-0 text-label font-extrabold text-basalt">{distanceText(t, distanceM)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** 카드에서 "지도에서 찾기"로 왔으면(/map?id=…) 그 돌하르방의 힌트를 먼저 펼쳐요 */
function PickFromQuery({ onPick }: { onPick: (id: string) => void }) {
  const id = useSearchParams().get("id");
  useEffect(() => {
    if (id) onPick(id);
  }, [id, onPick]);
  return null;
}
