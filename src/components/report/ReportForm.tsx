"use client";

import Link from "next/link";
import { Camera, MapPin } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { useDexApi } from "@/components/dex/useDexApi";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { TextArea, TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { REPORT_COORD_DECIMALS, REPORT_LIMIT_PER_DAY, REPORT_NAME_MAX, REPORT_TEXT_MAX } from "@/lib/constants";
import type { DexEntry } from "@/lib/dex";
import { getFreshFix, type Fix } from "@/lib/location";
import { checkReportFix, checkReportText, type ReportKind } from "@/lib/report";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { getAccessToken } from "@/lib/supabase/browser";

const pickEntries = (json: Record<string, unknown>) => json.entries as DexEntry[];
type FieldErrors = Partial<Record<"name" | "description" | "targetId" | "place" | "consent" | "photo", string>>;

/** 제보하기: 돌하르방 앞에서 지금 위치와 함께 보내요 */
export function ReportForm() {
  const { state } = useDexApi("/api/dex", pickEntries);
  const selectId = useId();
  const photoId = useId();
  const [kind, setKind] = useState<ReportKind>("new");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetId, setTargetId] = useState("");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [consent, setConsent] = useState(false);
  const [fix, setFix] = useState<Fix | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState<string>();
  const [duplicate, setDuplicate] = useState<string>();
  const [busy, setBusy] = useState<"place" | "send" | null>(null);
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  async function findPlace() {
    setBusy("place");
    setErrors((e) => ({ ...e, place: undefined }));
    try {
      const got = await getFreshFix();
      const bad = checkReportFix(got);
      setFix(bad ? null : got);
      if (bad) setErrors((e) => ({ ...e, place: bad }));
    } catch (e) {
      const denied = (e as GeolocationPositionError)?.code === 1;
      setErrors((x) => ({ ...x, place: denied ? "위치 권한이 꺼져 있어요. 설정에서 위치를 허용해주세요." : "위치를 받지 못했어요. 다시 시도해주세요." }));
    }
    setBusy(null);
  }

  async function send(force: boolean) {
    const checked = checkReportText({ kind, name, description, targetId });
    const next: FieldErrors = checked.ok ? {} : { [checked.field]: checked.error };
    if (!consent) next.consent = "위치 저장에 동의해야 보낼 수 있어요.";
    else if (!fix) next.place = "돌하르방 앞에서 지금 위치를 담아주세요.";
    setErrors(next);
    setFailed(undefined);
    if (Object.keys(next).length > 0 || !checked.ok || !fix) return;

    setBusy("send");
    try {
      const token = await getAccessToken();
      const form = new FormData();
      for (const [k, v] of Object.entries(checked.value)) form.set(k, v);
      form.set("lat", String(fix.lat));
      form.set("lng", String(fix.lng));
      form.set("accuracy", String(fix.accuracyM));
      form.set("consent", "1");
      if (force) form.set("force", "1");
      if (photo) form.set("photo", photo.blob, "photo.jpg");
      const res = await fetch("/api/report", { method: "POST", headers: { authorization: `Bearer ${token ?? ""}` }, body: form });
      const json = await res.json();
      if (json.ok) return setLeft(json.left);
      if (json.reason === "duplicate") return setDuplicate(json.message);
      setFailed(json.message ?? "잠시 후 다시 시도해주세요.");
    } catch {
      setFailed("인터넷 연결을 확인하고 다시 시도해주세요.");
    } finally {
      setBusy(null);
    }
  }

  if (left !== null) {
    return (
      <div className="space-y-4" data-testid="report-done">
        <Notice title="제보를 보냈어요. 고마워요!">
          관리자가 확인한 뒤 도감에 반영해요. 오늘은 {left}번 더 보낼 수 있어요.
        </Notice>
        <Link href="/me" className={buttonClass("primary", "lg", true)}>
          내 정보로 돌아가기
        </Link>
      </div>
    );
  }

  const entries = state.kind === "ready" ? state.data : [];
  return (
    <form
      className="space-y-4"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void send(false);
      }}
    >
      <div role="group" aria-label="제보 종류" className="flex gap-2">
        <Chip selected={kind === "new"} onClick={() => { setKind("new"); setErrors({}); }}>
          도감에 없어요
        </Chip>
        <Chip selected={kind === "correction"} onClick={() => { setKind("correction"); setErrors({}); }}>
          위치가 달라요
        </Chip>
      </div>

      <Card className="space-y-5">
        {kind === "new" ? (
          <TextField
            label="이름"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 우리 동네 돌하르방"
            hint={`${REPORT_NAME_MAX}자까지`}
            error={errors.name}
            autoComplete="off"
          />
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={selectId} className="text-label font-bold text-basalt">
              어느 돌하르방인가요?
            </label>
            <select
              id={selectId}
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              aria-invalid={errors.targetId ? true : undefined}
              className="h-12 w-full rounded-input bg-surface px-4 text-body text-basalt ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-basalt aria-invalid:ring-2 aria-invalid:ring-error"
            >
              <option value="">골라주세요</option>
              {entries.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.no}번 · {e.found ? e.name : `??? (${e.region})`}
                </option>
              ))}
            </select>
            {errors.targetId && <Notice tone="error" title={errors.targetId} />}
          </div>
        )}
        <TextArea
          label="설명 (선택)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={kind === "new" ? "어디에 있는지, 어떻게 생겼는지 알려주세요" : "실제로는 어디에 있는지 알려주세요"}
          hint={`${REPORT_TEXT_MAX}자까지 · 전화번호 같은 개인정보는 적지 말아주세요`}
          error={errors.description}
        />
        <div className="space-y-2">
          <p className="text-label font-bold text-basalt">사진 (선택)</p>
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element -- 이 기기에만 있는 미리보기라 최적화가 필요 없어요
            <img src={photo.url} alt="보낼 사진 미리보기" className="max-h-56 rounded-button object-contain" />
          )}
          <input
            id={photoId}
            type="file"
            accept="image/*"
            className="peer sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const blob = await shrinkPhoto(file);
              setErrors((x) => ({ ...x, photo: blob ? undefined : "이 사진은 열 수 없어요. 다른 사진을 골라주세요." }));
              if (blob) setPhoto({ blob, url: URL.createObjectURL(blob) });
            }}
          />
          <label htmlFor={photoId} className={`${buttonClass("secondary", "md", true)} cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-basalt`}>
            <Camera aria-hidden size={18} strokeWidth={2.4} />
            {photo ? "다른 사진으로 바꾸기" : "사진 넣기"}
          </label>
          {errors.photo && <Notice tone="error" title={errors.photo} />}
        </div>
      </Card>

      <Card className="space-y-4">
        <label className="tap flex items-start gap-3 text-label text-text">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-basalt" checked={consent} onChange={(e) => { setConsent(e.target.checked); if (!e.target.checked) setFix(null); }} />
          <span>
            <b className="text-basalt">이 돌하르방의 위치를 저장하는 데 동의해요</b>
            <span className="mt-1 block text-caption text-text-soft">
              지금 내 위치를 돌하르방 위치로 보고, 소수점 {REPORT_COORD_DECIMALS}자리(약 10m 단위)로 줄여 저장해요. 누가 보냈는지는 제보에 적지 않아요.
            </span>
          </span>
        </label>
        {errors.consent && <Notice tone="error" title={errors.consent} />}
        <Button full variant="secondary" disabled={!consent || busy !== null} icon={<MapPin aria-hidden size={18} strokeWidth={2.4} />} onClick={() => void findPlace()}>
          {busy === "place" ? "위치 확인 중이에요" : fix ? "위치 다시 담기" : "돌하르방 앞에서 위치 담기"}
        </Button>
        {fix && <Notice title={`위치를 담았어요 (오차 약 ${Math.round(fix.accuracyM)}m)`} />}
        {errors.place && <Notice tone="error" title={errors.place} />}
      </Card>

      {failed && <Notice tone="error" title={failed} />}
      {duplicate ? (
        <Card className="space-y-3" data-testid="report-duplicate">
          <Notice title="이미 있는 돌하르방일 수 있어요">{duplicate}</Notice>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" disabled={busy !== null} onClick={() => setDuplicate(undefined)}>
              그만두기
            </Button>
            <Button disabled={busy !== null} onClick={() => void send(true)}>
              그래도 보내기
            </Button>
          </div>
        </Card>
      ) : (
        <Button full size="lg" type="submit" disabled={busy !== null}>
          {busy === "send" ? "보내는 중이에요" : "제보 보내기"}
        </Button>
      )}
      <p className="text-center text-caption text-text-soft">하루에 {REPORT_LIMIT_PER_DAY}번까지 보낼 수 있어요. 관리자가 확인한 뒤에만 다른 사람에게 보여요.</p>
    </form>
  );
}
