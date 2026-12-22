"use client";

// 찍어서 채우기: 앱 안 실시간 카메라로 찍은 사진만 받아요 (갤러리 업로드 없음).
// 순서: 위치 동의 → 카메라 열기(서버가 1회용 촬영 토큰 발급) → 촬영(그 순간 GPS 함께) → 서버 확인 → 도감 채움
import Link from "next/link";
import { Camera, CircleAlert, LocateFixed, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LocationConsent } from "./LocationConsent";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { HarubangPhoto } from "@/components/ui/Harubang";
import { Notice } from "@/components/ui/Notice";
import { CAPTURE_MAX_ACCURACY_M, PHOTO_MAX_EDGE_PX } from "@/lib/constants";
import { useDemoMode } from "@/lib/demo";
import { getFreshFix, useLocationPermission, type Fix } from "@/lib/location";
import { getAccessToken } from "@/lib/supabase/browser";

type Phase =
  | { kind: "idle" }
  | { kind: "starting" }
  | { kind: "live" }
  | { kind: "preview"; blob: Blob; url: string; fix: Fix | null }
  | { kind: "uploading"; url: string }
  | { kind: "done"; url: string; id: string; name: string; replaced: boolean }
  | { kind: "error"; title: string; message: string; retry: "camera" | "preview" };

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

export function CameraCapture({ dolharubangId, label }: { dolharubangId: string; label: string }) {
  const demo = useDemoMode();
  const location = useLocationPermission();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const tokenRef = useRef<{ token: string; expiresAt: number } | null>(null);
  const watchRef = useRef<number | null>(null);
  const lastFixRef = useRef<Fix | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [online, setOnline] = useState(true);

  const canRegister = demo || location.state === "granted";

  const stopAll = useCallback(() => {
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
      body: JSON.stringify({ dolharubangId }),
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.message ?? "잠시 후 다시 시도해주세요.");
    tokenRef.current = { token: json.token, expiresAt: Date.now() + (json.expiresInS - 5) * 1000 };
  }, [dolharubangId]);

  const openCamera = useCallback(async () => {
    setPhase({ kind: "starting" });
    try {
      await fetchToken();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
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
          { enableHighAccuracy: true, maximumAge: 0 },
        );
      }
      setPhase({ kind: "live" });
    } catch (e) {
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
        retry: "camera",
      });
    }
  }, [demo, fetchToken, stopAll]);

  const shoot = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const blob = await grabFrame(video);
    // 촬영 순간 위치: 방금 받은 값이 신선하면 쓰고, 아니면 새로 받아요
    let fix: Fix | null = null;
    if (!demo) {
      const recent = lastFixRef.current;
      fix = recent && Date.now() - recent.timestampMs < 5000 ? recent : await getFreshFix().catch(() => null);
    }
    stopAll();
    setPhase({ kind: "preview", blob, url: URL.createObjectURL(blob), fix });
  }, [demo, stopAll]);

  const submit = useCallback(async () => {
    if (phase.kind !== "preview") return;
    const { blob, url, fix } = phase;
    setPhase({ kind: "uploading", url });
    try {
      if (!tokenRef.current || Date.now() > tokenRef.current.expiresAt) await fetchToken();
      const access = await getAccessToken();
      const form = new FormData();
      form.set("token", tokenRef.current!.token);
      form.set("photo", blob, "capture.jpg");
      if (demo) form.set("demo", "1");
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
      if (!json.ok) {
        const far = json.reason === "too_far" && json.distanceM ? ` (돌하르방까지 약 ${json.distanceM}m)` : "";
        tokenRef.current = json.reason?.startsWith("token") ? null : tokenRef.current;
        setPhase({
          kind: "error",
          title: json.reason === "too_far" ? "아직 멀어요, 더 가까이 가보세요" : "등록하지 못했어요",
          message: `${json.message}${far}`,
          retry: "camera",
        });
        return;
      }
      tokenRef.current = null;
      setPhase({ kind: "done", url, id: json.id, name: json.name, replaced: json.replaced });
    } catch {
      setPhase({
        kind: "error",
        title: "사진을 올리지 못했어요",
        message: "인터넷 연결을 확인하고 다시 시도해주세요.",
        retry: "preview",
      });
    }
  }, [phase, demo, fetchToken]);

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
        <div className="w-44 animate-pop-in">
          <HarubangPhoto src={phase.url} alt={`내가 찍은 ${phase.name}`} />
        </div>
        <div>
          <p className="text-caption font-bold text-persimmon-deep">{phase.replaced ? "사진을 바꿨어요" : "도감을 채웠어요"}</p>
          <p className="mt-1 text-title font-extrabold text-basalt">{phase.name}</p>
          {demo && <p className="mt-1 text-caption text-text-soft">데모 모드로 채운 칸이에요</p>}
        </div>
        <Link href={`/card?id=${encodeURIComponent(phase.id)}`} className={buttonClass("primary", "lg", true)}>
          카드 보기
        </Link>
        <Link href="/" className={buttonClass("ghost", "md", true)}>
          도감으로
        </Link>
      </div>
    );
  }

  const showVideo = phase.kind === "starting" || phase.kind === "live";
  const previewUrl = phase.kind === "preview" || phase.kind === "uploading" ? phase.url : null;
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
            <p className="text-label font-bold">{label}</p>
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

      {phase.kind === "idle" || phase.kind === "error" ? (
        <Button
          full
          size="lg"
          onClick={() => (phase.kind === "error" && phase.retry === "preview" ? void submit() : void openCamera())}
          disabled={!online}
          icon={<Camera aria-hidden size={20} strokeWidth={2.4} />}
        >
          {phase.kind === "error" ? "다시 찍기" : "카메라 열기"}
        </Button>
      ) : phase.kind === "starting" ? (
        <Button full size="lg" disabled>
          카메라 여는 중이에요
        </Button>
      ) : phase.kind === "live" ? (
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => (stopAll(), setPhase({ kind: "idle" }))} icon={<X aria-hidden size={18} />}>
            닫기
          </Button>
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
          <Button disabled={phase.kind === "uploading" || !online} onClick={() => void submit()}>
            {phase.kind === "uploading" ? "확인 중이에요" : "이 사진으로 등록"}
          </Button>
        </div>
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
