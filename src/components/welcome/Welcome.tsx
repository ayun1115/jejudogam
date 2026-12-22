"use client";

import { BookOpen, Camera, FlaskConical, Map } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LocationConsent } from "@/components/capture/LocationConsent";
import { HarubangBook } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { HarubangSilhouette } from "@/components/ui/Harubang";
import { Notice } from "@/components/ui/Notice";
import { CAPTURE_RADIUS_M } from "@/lib/constants";
import { cx } from "@/lib/cx";
import { setDemoMode } from "@/lib/demo";
import { useLocationPermission } from "@/lib/location";
import { brand } from "@/lib/tokens";
import { setWelcomeSeen, useWelcomeSeen } from "@/lib/welcome";

const STEPS = 3;
const HOW = [
  { Icon: Map, title: "특징으로 찾아요", text: "실루엣과 특징 힌트를 보고 어디에 있을지 맞혀 보세요." },
  { Icon: Camera, title: "앞에서 찍어요", text: `돌하르방 ${CAPTURE_RADIUS_M}m 안에서 앱 카메라로 찍으면 어떤 돌하르방인지 찾아줘요.` },
  { Icon: BookOpen, title: "도감이 채워져요", text: "실루엣이 내 사진으로 바뀌고, 이름과 위치가 열려요." },
];

/** 처음 들어왔을 때 한 번만 보이는 안내 (내 정보에서 다시 볼 수 있어요) */
export function Welcome({ demoAllowed }: { demoAllowed: boolean }) {
  return useWelcomeSeen() ? null : <WelcomeDialog demoAllowed={demoAllowed} />;
}

function WelcomeDialog({ demoAllowed }: { demoAllowed: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(1);
  const router = useRouter();
  const location = useLocationPermission();
  const done = () => setWelcomeSeen(true);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  // 다음 장으로 가면 맨 위부터, 화면 읽기도 새 제목부터 시작해요
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
    ref.current?.querySelector<HTMLElement>("[data-step-title]")?.focus();
  }, [step]);

  return (
    <dialog
      ref={ref}
      aria-label="처음 안내"
      onCancel={(e) => {
        e.preventDefault(); // 뒤로 가기·Esc 는 "나중에"와 같아요
        done();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto break-keep bg-ivory text-text"
    >
      <div className="mx-auto flex min-h-full max-w-[480px] flex-col px-5 pb-8 pt-4">
        <div className="flex min-h-12 items-center justify-between">
          <div role="img" aria-label={`${STEPS}장 중 ${step}번째`} className="flex gap-2">
            {Array.from({ length: STEPS }, (_, i) => (
              <span key={i} className={cx("h-2 rounded-full transition-[width]", i + 1 === step ? "w-6 bg-basalt" : "w-2 bg-line")} />
            ))}
          </div>
          {step < STEPS && (
            <Button variant="ghost" className="-mr-3" onClick={done}>
              건너뛰기
            </Button>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-center py-6">
          {step === 1 && (
            <div className="flex flex-col items-center text-center">
              <HarubangBook className="h-[220px]" />
              <h1 data-step-title tabIndex={-1} className="mt-8 text-title font-extrabold text-basalt outline-none!">
                {brand.name}
              </h1>
              <p className="mt-1 text-label text-text-soft">{brand.slogan}</p>
              <p className="mt-5 text-body leading-relaxed text-text">
                제주 곳곳에 숨은 돌하르방을
                <br />
                직접 찾아가 내 사진으로 도감을 채워요.
              </p>
            </div>
          )}

          {step === 2 && (
            <>
              <h1 data-step-title tabIndex={-1} className="mb-6 text-title font-extrabold text-basalt outline-none!">
                이렇게 모아요
              </h1>
              <ol className="space-y-3">
                {HOW.map(({ Icon, title, text }, i) => (
                  <li key={title} className="flex gap-4 rounded-card bg-surface p-5 shadow-soft">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-basalt">
                      <Icon aria-hidden size={24} strokeWidth={2.2} />
                    </span>
                    <div>
                      <h2 className="text-body font-extrabold text-basalt">
                        {i + 1}. {title}
                      </h2>
                      <p className="mt-1 text-label leading-relaxed text-text">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <SampleCard />
            </>
          )}

          {step === 3 && (
            <>
              <h1 data-step-title tabIndex={-1} className="mb-6 text-title font-extrabold text-basalt outline-none!">
                마지막으로, 위치예요
              </h1>
              {location.state === "granted" ? (
                <Notice title="위치 사용에 이미 동의했어요">내 정보에서 언제든 취소할 수 있어요.</Notice>
              ) : (
                location.state !== "unknown" && (
                  <LocationConsent
                    state={location.state}
                    purpose="map"
                    onConsent={async () => {
                      const ok = await location.requestConsent();
                      if (ok) done();
                      return ok;
                    }}
                  />
                )
              )}
              {demoAllowed && (
                <div className="mt-6 text-center">
                  <p className="mb-2 text-label font-bold text-basalt">제주에 계시지 않나요?</p>
                  <Button
                    full
                    variant="secondary"
                    icon={<FlaskConical aria-hidden size={18} strokeWidth={2.4} />}
                    onClick={() => {
                      setDemoMode(true);
                      done();
                      router.push("/map");
                    }}
                  >
                    데모 모드로 체험하기
                  </Button>
                  <p className="mt-2 text-caption text-text-soft">위치 확인 없이 찍어볼 수 있어요. 이때 채운 칸에는 &ldquo;데모&rdquo; 표시가 남아요.</p>
                </div>
              )}
            </>
          )}
        </div>

        {step < STEPS ? (
          <Button full size="lg" onClick={() => setStep(step + 1)}>
            다음
          </Button>
        ) : location.state === "needs-consent" ? (
          <Button full size="lg" variant="ghost" onClick={done}>
            나중에 할게요
          </Button>
        ) : (
          <Button full size="lg" onClick={done}>
            도감 보러 가기
          </Button>
        )}
      </div>
    </dialog>
  );
}

/** 다 채운 카드가 어떻게 생겼는지 보여주는 예시. 진짜 하르방의 이름과 사진은 미리 알려주지 않아요. */
function SampleCard() {
  return (
    <figure data-testid="sample-card" className="mt-3 flex items-center gap-4 rounded-card bg-surface p-4 shadow-soft">
      <div className="relative flex aspect-[4/5] w-24 shrink-0 items-end justify-center overflow-hidden rounded-button bg-persimmon-soft">
        <HarubangSilhouette className="mb-2 w-14 bg-basalt" />
        <span className="absolute left-1.5 top-1.5 rounded-full bg-surface px-2 text-caption font-bold text-text">예시</span>
      </div>
      <figcaption className="min-w-0">
        <p className="text-caption font-bold text-persimmon-deep">이렇게 채워져요</p>
        <p className="mt-0.5 text-heading font-extrabold text-basalt">하르방 이름</p>
        <p className="mt-1 text-label text-text">왼쪽에는 내가 찍은 사진, 여기에는 이름과 위치, 특징이 나와요.</p>
      </figcaption>
    </figure>
  );
}
