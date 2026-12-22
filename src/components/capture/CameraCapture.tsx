"use client";

// 돌하르방 찍기: 앱 안 실시간 카메라로 찍은 사진만 받아요 (갤러리 업로드 없음).
// 순서: 위치 동의 → 카메라 열기(서버가 1회용 촬영 토큰 발급) → 촬영(그 순간 GPS 함께)
//      → 서버가 GPS로 어떤 돌하르방인지 찾고, 켜져 있으면 AI로 사진도 확인 → 도감 채움
import Link from "next/link";
import { Camera, CircleAlert, LocateFixed, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LocationConsent } from "./LocationConsent";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MysteryHarubang } from "@/components/ui/Harubang";
import { PhotoImage } from "@/components/ui/PhotoImage";
import { Notice } from "@/components/ui/Notice";
import { CAPTURE_MAX_ACCURACY_M, PHOTO_MAX_EDGE_PX } from "@/lib/constants";
import { useDemoMode } from "@/lib/demo";
import type { DexEntry } from "@/lib/dex";
import type { PhotoCheckResult } from "@/lib/server/capture";
import { getFreshFix, useLocationPermission, type Fix } from "@/lib/location";
import { takeSaveNote } from "@/lib/save-note";
import { getAccessToken } from "@/lib/supabase/browser";

/** 이보다 오래된 위치는 찍을 때 다시 받아요 */
const FRESH_FIX_MS = 5000;

const ERROR_TITLE: Record<string, string> = {
  too_far: "아직 멀어요, 더 가까이 가보세요",
  none_near: "근처에 도감 돌하르방이 없어요",
  not_statue: "돌하르방이 보이지 않아요",
  different_statue: "다른 돌하르방 같아요",
};

/** 찍은 사진과 그 순간의 위치 */
type Shot = { blob: Blob; url: string; fix: Fix | null };

type Phase =
  | { kind: "idle" }
  | { kind: "starting" }
  | { kind: "live" }
  | { kind: "preview"; shot: Shot }
  | { kind: "uploading"; url: string }
  /** 가까이에 여러 개가 있거나 이미 채운 칸일 때 */
  | { kind: "choose"; shot: Shot; candidates: DexEntry[] }
  | { kind: "done"; url: string; id: string; name: string; replaced: boolean; photoCheck: PhotoCheckResult; saveNote: boolean }
  | { kind: "error"; title: string; message: string; resend?: Shot };

/** 카메라 화면을 사진(JPEG)으로 만들어요. 캔버스로 다시 그리면 사진 속 위치·시간 정보는 사라져요. */
function grabFrame(video: HTMLVideoElement): Promise<Blob> {
  const scale = Math.min(1, PHOTO_MAX_EDGE_PX / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/jpeg", 0.85),
  );
}

/** dolharubangId 가 없으면 지도에서 바로 찍는 중: 카메라가 저절로 열리고, 어떤 돌하르방인지는 GPS로 찾아요 */
export function CameraCapture({ dolharubangId }: { dolharubangId: string | null }) {
  const fromMap = dolharubangId === null;
  const demo = useDemoMode();
  const location = useLocationPermission();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const tokenRef = useRef<{ token: string; expiresAt: number } | null>(null);
  const watchRef = useRef<number | null>(null);
  const lastFixRef = useRef<Fix | null>(null);
  // 카메라가 켜지는 사이에 화면을 떠났는지 알아보는 번호
  const runRef = useRef(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  // AI 사진 확인이 켜져 있는지 (켜져 있으면 사진을 구글에 보낸다고 미리 알려요)
  const [aiOn, setAiOn] = useState(false);
  const [online, setOnline] = useState(true);

  const canRegister = demo || location.state === "granted";

  const stopAll = useCallback(() => {
    runRef.current++;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
  }, []);

  // 화면을 떠나거나 숨겨지면 카메라와 위치 추적을 꺼요
  // (Next.js는 떠난 화면을 숨겨만 두기 때문에, 돌아왔을 때 처음부터 시작하도록 상태도 되돌려요)
  useLayoutEffect(
    () => () => {
      stopAll();
      tokenRef.current = null;
      lastFixRef.current = null;
      setPhase({ kind: "idle" });
    },
    [stopAll],
  );

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const fetchToken = useCallback(async () => {
    const access = await getAccessToken();
    if (!access) throw new Error("로그인 정보를 받지 못했어요. 새로고침해주세요.");
    const res = await fetch("/api/capture/start", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${access}` },
      body: JSON.stringify(fromMap ? {} : { dolharubangId }),
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.message ?? "잠시 후 다시 시도해주세요.");
    tokenRef.current = { token: json.token, expiresAt: Date.now() + (json.expiresInS - 5) * 1000 };
    setAiOn(json.photoCheck === true);
  }, [dolharubangId, fromMap]);

  const openCamera = useCallback(async () => {
    stopAll();
    const run = runRef.current;
    lastFixRef.current = null;
    setAccuracy(null);
    setPhase({ kind: "starting" });
    try {
      await fetchToken();
      if (run !== runRef.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } },
        audio: false,
      });
      if (run !== runRef.current) return stream.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      if (run !== runRef.current) return;
      if (!demo) {
        watchRef.current = navigator.geolocation.watchPosition(
          (p) => {
            lastFixRef.current = {
              lat: p.coords.latitude,
              lng: p.coords.longitude,
              accuracyM: p.coords.accuracy,
              timestampMs: p.timestamp,
            };
            setAccuracy(Math.round(p.coords.accuracy));
          },
          () => setAccuracy(null),
          // 지도에서 방금 받은 위치가 있으면 기다리지 않고 바로 써요
          { enableHighAccuracy: true, maximumAge: FRESH_FIX_MS },
        );
      }
      setPhase({ kind: "live" });
    } catch (e) {
      if (run !== runRef.current) return;
      stopAll();
      const name = (e as DOMException)?.name;
      setPhase({
        kind: "error",
        title: name === "NotAllowedError" ? "카메라 권한이 꺼져 있어요" : "카메라를 열지 못했어요",
        message:
          name === "NotAllowedError"
            ? "휴대폰 설정에서 이 브라우저의 카메라를 허용한 뒤 다시 시도해주세요."
            : name === "NotFoundError"
              ? "이 기기에서 카메라를 찾지 못했어요."
              : (e as Error)?.message || "잠시 후 다시 시도해주세요.",
      });
    }
  }, [demo, fetchToken, stopAll]);

  // 지도에서 왔으면 한 번 더 누르지 않게 카메라를 바로 열어요
  const autoOpen = fromMap && canRegister;
  useEffect(() => {
    if (!autoOpen) return;
    const t = setTimeout(() => void openCamera(), 0);
    return () => clearTimeout(t);
  }, [autoOpen, openCamera]);

  const shoot = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const recent = lastFixRef.current;
    const blob = await grabFrame(video);
    const url = URL.createObjectURL(blob);
    stopAll();
    // 촬영 순간 위치: 방금 받은 값이 신선하면 쓰고, 아니면 새로 받아요
    let fix: Fix | null = demo ? null : recent;
    if (!demo && !(recent && Date.now() - recent.timestampMs < FRESH_FIX_MS)) {
      const run = runRef.current;
      setPhase({ kind: "uploading", url });
      // 새로 받지 못하면 조금 전 위치라도 보내요 (너무 오래됐는지는 서버가 판단해요)
      fix = await getFreshFix(8000).catch(() => recent);
      if (run !== runRef.current) return;
      if (!fix) {
        setPhase({
          kind: "error",
          title: "위치를 받지 못했어요",
          message: "하늘이 보이는 곳에서 잠시 기다린 뒤 다시 찍어주세요.",
        });
        return;
      }
    }
    setPhase({ kind: "preview", shot: { blob, url, fix } });
  }, [demo, stopAll]);

  const submit = useCallback(async (shot: Shot, choice?: string) => {
    const { blob, url, fix } = shot;
    setPhase({ kind: "uploading", url });
    try {
      // 고르는 중에는 "위치 확인을 통과한 후보" 토큰을 그대로 써야 해서 새로 받지 않아요
      if (!choice && (!tokenRef.current || Date.now() > tokenRef.current.expiresAt)) await fetchToken();
      const access = await getAccessToken();
      const form = new FormData();
      form.set("token", tokenRef.current!.token);
      form.set("photo", blob, "capture.jpg");
      if (demo) form.set("demo", "1");
      if (choice) form.set("choice", choice);
      if (fix) {
        form.set("lat", String(fix.lat));
        form.set("lng", String(fix.lng));
        form.set("accuracy", String(fix.accuracyM));
        form.set("timestamp", String(fix.timestampMs));
      }
      const res = await fetch("/api/capture/submit", {
        method: "POST",
        headers: { authorization: `Bearer ${access}` },
        body: form,
      });
      const json = await res.json();
      if (json.reason === "choose") {
        tokenRef.current = { token: json.token, expiresAt: Date.now() + (json.expiresInS - 5) * 1000 };
        setPhase({ kind: "choose", shot, candidates: json.candidates });
        return;
      }
      if (!json.ok) {
        const far = json.reason === "too_far" && json.distanceM ? ` (돌하르방까지 약 ${json.distanceM}m)` : "";
        if (choice || json.reason?.startsWith("token")) tokenRef.current = null;
        setPhase({
          kind: "error",
          title: ERROR_TITLE[json.reason] ?? "등록하지 못했어요",
          message: `${json.message}${far}`,
        });
        return;
      }
      tokenRef.current = null;
      const saveNote = await takeSaveNote().catch(() => false);
      setPhase({ kind: "done", url, id: json.id, name: json.name, replaced: json.replaced, photoCheck: json.photoCheck, saveNote });
    } catch {
      setPhase({
        kind: "error",
        title: "사진을 올리지 못했어요",
        message: "인터넷 연결을 확인하고 다시 시도해주세요.",
        resend: choice ? undefined : shot,
      });
    }
  }, [demo, fetchToken]);

  // ---------- 화면 ----------
  if (!canRegister) {
    return (
      <div className="space-y-4">
        <LocationConsent state={location.state} onConsent={location.requestConsent} />
        <Button full size="lg" disabled data-testid="register-blocked">
          <Camera aria-hidden size={20} strokeWidth={2.4} /> 위치 동의 후 찍을 수 있어요
        </Button>
      </div>
    );
  }

  if (phase.kind === "done") {
    return (
      <div className="flex flex-col items-center gap-5 py-4 text-center" data-testid="capture-done">
        <div className="relative aspect-[4/5] w-52 animate-pop-in overflow-hidden rounded-card bg-muted shadow-soft">
          <PhotoImage src={phase.url} alt={`내가 찍은 ${phase.name}`} />
        </div>
        <div>
          <p className="text-caption font-bold text-persimmon-deep">{phase.replaced ? "사진을 바꿨어요" : "도감을 채웠어요"}</p>
          <p className="mt-1 text-title font-extrabold text-basalt">{phase.name}</p>
          {phase.photoCheck === "ok" && <p className="mt-1 text-caption text-text-soft">AI가 사진 속 돌하르방도 확인했어요</p>}
          {phase.photoCheck === "skipped" && (
            <p className="mt-1 text-caption text-text-soft">AI 사진 확인은 지금 쓸 수 없어서 건너뛰었어요</p>
          )}
          {demo && <p className="mt-1 text-caption text-text-soft">데모 모드로 채운 칸이에요</p>}
        </div>
        {phase.saveNote && <SaveNote onClose={() => setPhase({ ...phase, saveNote: false })} />}
        <Link href={`/card?id=${encodeURIComponent(phase.id)}`} className={buttonClass("primary", "lg", true)}>
          카드 보기
        </Link>
        <Link href={fromMap ? "/map" : "/"} className={buttonClass("ghost", "md", true)}>
          {fromMap ? "지도로 돌아가기" : "도감으로"}
        </Link>
      </div>
    );
  }

  if (phase.kind === "choose") {
    const { shot, candidates } = phase;
    const single = candidates.length === 1;
    return (
      <div className="space-y-5" data-testid="capture-choose">
        <div className="flex items-center gap-4">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-card bg-muted">
            <PhotoImage src={shot.url} alt="방금 찍은 사진" />
          </div>
          <div>
            <h2 className="text-heading font-extrabold text-basalt">
              {single ? "이미 수집한 돌하르방이에요" : "어느 돌하르방인가요?"}
            </h2>
            <p className="mt-1 text-label text-text-soft">
              {single ? "바꾸면 예전 사진은 지워져요." : "가까이에 여러 개가 있어요. 찍은 돌하르방을 골라주세요."}
            </p>
          </div>
        </div>
        <ul className="space-y-3">
          {candidates.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                disabled={!online}
                onClick={() => void submit(shot, c.id)}
                className="tap flex w-full items-center gap-4 rounded-card bg-surface p-4 text-left shadow-soft active:bg-muted"
              >
                <span className="flex w-14 shrink-0 justify-center">
                  <MysteryHarubang kind={c.found ? undefined : c.silhouette} className="w-8" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-extrabold text-basalt">{c.found ? c.name : "???"}</span>
                  <span className="block text-caption text-text-soft">
                    No. {c.no}
                    {!single && i === 0 && " · 가장 가까워요"}
                    {!single && c.found && " · 이미 수집함"}
                  </span>
                </span>
                <span className="shrink-0 text-label font-extrabold text-basalt">{c.found ? "사진 바꾸기" : "이거예요"}</span>
              </button>
            </li>
          ))}
        </ul>
        <Button
          full
          variant="secondary"
          onClick={() => {
            tokenRef.current = null;
            void openCamera();
          }}
          icon={<RotateCcw aria-hidden size={18} strokeWidth={2.4} />}
        >
          다시 찍기
        </Button>
        {fromMap && (
          <Link href="/map" className={buttonClass("ghost", "md", true)}>
            저장하지 않고 지도로
          </Link>
        )}
      </div>
    );
  }

  const showVideo = phase.kind === "starting" || phase.kind === "live";
  const previewUrl = phase.kind === "preview" ? phase.shot.url : phase.kind === "uploading" ? phase.url : null;
  const resend = phase.kind === "error" ? phase.resend : undefined;
  const accuracyOk = accuracy !== null && accuracy <= CAPTURE_MAX_ACCURACY_M;

  return (
    <div className="space-y-4">
      {!online && <Notice tone="offline" title="오프라인이에요">연결되면 사진을 올릴 수 있어요.</Notice>}

      <div className="relative aspect-[3/4] overflow-hidden rounded-card bg-basalt">
        <video
          ref={videoRef}
          playsInline
          muted
          className={showVideo ? "absolute inset-0 h-full w-full object-cover" : "hidden"}
        />
        {previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- 방금 찍은 사진 미리보기
          <img src={previewUrl} alt="방금 찍은 사진" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {phase.kind === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ivory">
            <Camera aria-hidden size={36} strokeWidth={2} />
            <p className="text-label font-bold">돌하르방이 화면에 꽉 차게 찍어주세요</p>
          </div>
        )}
        {phase.kind === "live" && !demo && (
          <div
            className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-caption font-bold text-basalt"
            aria-live="polite"
          >
            <LocateFixed aria-hidden size={14} strokeWidth={2.6} />
            {accuracy === null ? "위치 찾는 중" : accuracyOk ? `위치 정확도 ±${accuracy}m` : `위치가 부정확해요 ±${accuracy}m`}
          </div>
        )}
      </div>

      {phase.kind === "error" && (
        <Notice tone="error" title={phase.title}>
          {phase.message}
        </Notice>
      )}

      {phase.kind === "preview" && aiOn && (
        <p className="text-caption text-text-soft" data-testid="ai-notice">
          등록하면 사진을 구글 AI(Gemini)로 보내 돌하르방이 맞는지 확인해요. 구글이 사진을 보거나 AI 개선에 쓸 수 있으니,{" "}
          <strong className="font-extrabold text-basalt">사람 얼굴이 나왔다면 다시 찍어주세요.</strong>
        </p>
      )}

      {phase.kind === "idle" || phase.kind === "error" ? (
        <Button
          full
          size="lg"
          onClick={() => void (resend ? submit(resend) : openCamera())}
          disabled={!online}
          icon={<Camera aria-hidden size={20} strokeWidth={2.4} />}
        >
          {resend ? "다시 보내기" : phase.kind === "error" ? "다시 찍기" : "카메라 열기"}
        </Button>
      ) : phase.kind === "starting" ? (
        <Button full size="lg" disabled>
          카메라 여는 중이에요
        </Button>
      ) : phase.kind === "live" ? (
        <div className="flex items-center justify-between">
          {fromMap ? (
            <Link href="/map" className={buttonClass("ghost", "md")}>
              <X aria-hidden size={18} />
              지도로
            </Link>
          ) : (
            <Button variant="ghost" onClick={() => (stopAll(), setPhase({ kind: "idle" }))} icon={<X aria-hidden size={18} />}>
              닫기
            </Button>
          )}
          <button
            type="button"
            onClick={() => void shoot()}
            aria-label="사진 찍기"
            className="tap size-[72px] rounded-full bg-surface ring-4 ring-basalt ring-offset-4 ring-offset-ivory active:scale-95"
          />
          <span className="w-[88px]" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            disabled={phase.kind === "uploading"}
            onClick={() => void openCamera()}
            icon={<RotateCcw aria-hidden size={18} strokeWidth={2.4} />}
          >
            다시 찍기
          </Button>
          <Button disabled={phase.kind !== "preview" || !online} onClick={() => phase.kind === "preview" && void submit(phase.shot)}>
            {phase.kind === "uploading" ? "확인 중이에요" : "이 사진으로 등록"}
          </Button>
        </div>
      )}

      {fromMap && (phase.kind === "error" || phase.kind === "starting") && (
        <Link href="/map" className={buttonClass("ghost", "md", true)}>
          지도로 돌아가기
        </Link>
      )}

      <Card className="flex gap-3 text-caption text-text-soft">
        <CircleAlert aria-hidden size={16} strokeWidth={2.4} className="mt-0.5 shrink-0" />
        <p>
          현장에서 앱 카메라로 찍은 사진만 등록할 수 있어요. 찍는 순간의 위치는 확인에만 쓰고 저장하지 않아요.
        </p>
      </Card>
    </div>
  );
}

/** 첫 수집 뒤 한 번만 나오는 안내 */
function SaveNote({ onClose }: { onClose: () => void }) {
  return (
    <Card className="w-full space-y-3 text-left" data-testid="save-note">
      <div className="flex items-start gap-3">
        <CircleAlert aria-hidden size={20} strokeWidth={2.4} className="mt-0.5 shrink-0 text-basalt" />
        <div className="flex-1">
          <p className="text-label font-extrabold text-basalt">이 도감은 지금 쓰는 브라우저에서만 볼 수 있어요</p>
          <p className="mt-1 text-label text-text">
            브라우저 데이터를 지우면 다시 찾을 수 없어요. 내 정보에서 구글로 로그인하거나 도감을 파일로 내보내 두세요.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" onClick={onClose}>
          알겠어요
        </Button>
        <Link href="/me" className={buttonClass("secondary")}>
          내 정보로
        </Link>
      </div>
    </Card>
  );
}
