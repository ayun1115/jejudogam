"use client";

import Link from "next/link";
import { ChevronRight, CircleHelp, LogOut, MapPin, MessageSquarePlus, Pencil, ShieldCheck } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { NICKNAME_MAX, NICKNAME_MIN } from "@/lib/constants";
import { revokeLocationConsent, useLocationPermission, type LocationState } from "@/lib/location";
import { validateNickname } from "@/lib/nickname";
import { getAccessToken, getExistingAccessToken } from "@/lib/supabase/browser";
import { setWelcomeSeen } from "@/lib/welcome";
import { DeleteAccount } from "./DeleteAccount";
import { ExportDex } from "./ExportDex";
import { useAccount } from "./useAccount";

export function MyPage({ children }: { children?: ReactNode }) {
  const { account, setAccount, googleOn, askMerge, setAskMerge, message, login, loginAndMerge, logout } = useAccount();
  const [deleted, setDeleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = (job: () => Promise<void>) => async () => {
    setBusy(true);
    await job();
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      {deleted && (
        <Notice title="모두 지웠어요">수집 기록, 별명, 사진, 닉네임과 계정을 지웠어요. 다시 시작하면 새 도감이 만들어져요.</Notice>
      )}
      {message && <Notice tone={message.tone} title={message.text} />}

      <Card className="space-y-5">
        <Nickname key={account.kind} account={account.kind} onStarted={() => setAccount({ kind: "anonymous" })} />
        <div className="border-t border-line pt-5">
          {account.kind === "google" ? (
            <div className="space-y-3" data-testid="account-google">
              <p className="text-label text-text">
                <b className="text-basalt">구글로 로그인했어요</b>
                {account.email && <span className="block break-all text-text-soft">{account.email}</span>}
              </p>
              <Button full variant="secondary" disabled={busy} icon={<LogOut aria-hidden size={18} strokeWidth={2.4} />} onClick={run(logout)}>
                로그아웃
              </Button>
              <p className="text-caption text-text-soft">로그아웃해도 도감은 구글 계정에 남아 있어요.</p>
            </div>
          ) : askMerge ? (
            <div className="space-y-3" data-testid="ask-merge">
              <Notice title="이 구글 계정에는 이미 도감이 있어요">
                지금 이 기기에서 모은 도감을 그 도감과 합칠 수 있어요. 같은 돌하르방이 있으면 먼저 채운 기록을 남겨요.
              </Notice>
              <Button full disabled={busy} onClick={run(loginAndMerge)}>
                로그인하고 도감 합치기
              </Button>
              <Button full variant="ghost" onClick={() => setAskMerge(false)}>
                지금은 그대로 쓰기
              </Button>
            </div>
          ) : (
            <GoogleLogin on={googleOn} busy={busy || account.kind === "loading"} onLogin={run(login)} />
          )}
        </div>
      </Card>

      {(account.kind === "anonymous" || account.kind === "google") && <ExportDex />}

      <Card className="p-2">
        <MenuLink href="/report" icon={<MessageSquarePlus aria-hidden size={20} strokeWidth={2.2} />} label="미발견 돌하르방 제보하기" />
        <MenuLink href="/privacy" icon={<ShieldCheck aria-hidden size={20} strokeWidth={2.2} />} label="개인정보와 위치 정보 안내" />
        <MenuLink href="/" onClick={() => setWelcomeSeen(false)} icon={<CircleHelp aria-hidden size={20} strokeWidth={2.2} />} label="처음 안내 다시 보기" />
      </Card>

      <LocationCard />
      {children}

      {(account.kind === "anonymous" || account.kind === "google") && (
        <DeleteAccount
          loggedIn={account.kind === "google"}
          onDeleted={() => {
            setAccount({ kind: "none" });
            setDeleted(true);
          }}
        />
      )}
    </div>
  );
}

function MenuLink({ href, icon, label, onClick }: { href: string; icon: ReactNode; label: string; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="tap flex min-h-14 items-center gap-3 rounded-button px-3 text-label font-bold text-basalt active:bg-muted">
      {icon}
      <span className="flex-1">{label}</span>
      <ChevronRight aria-hidden size={18} strokeWidth={2.4} className="text-text-soft" />
    </Link>
  );
}

const noChange = () => () => {};
/** 카카오톡 같은 앱 안의 브라우저인지. 구글은 이런 곳에서 로그인을 막아요. */
const inAppBrowser = () => /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);

function GoogleLogin({ on, busy, onLogin }: { on: boolean | null; busy: boolean; onLogin: () => void }) {
  const inApp = useSyncExternalStore(noChange, inAppBrowser, () => false);
  const warning = "지금 도감은 이 브라우저에서만 볼 수 있어요. 브라우저 데이터를 지우면 다시 찾을 수 없어요.";
  // 로그인을 쓸 수 없을 때는 누를 수 없는 버튼 대신, 아래의 내보내기를 알려줘요
  if (on === false) {
    return <p className="text-label text-text">{warning} 도감을 채웠다면 백업·내보내기로 파일을 저장해 두세요.</p>;
  }
  return (
    <div className="space-y-3">
      <p className="text-label text-text">{warning} 구글로 로그인하면 휴대폰을 바꿔도 도감이 남아요.</p>
      {inApp && (
        <Notice title="다른 브라우저로 열어주세요">
          카카오톡 같은 앱 안에서는 구글 로그인이 안 돼요. 메뉴에서 &lsquo;다른 브라우저로 열기&rsquo;를 눌러 크롬이나 사파리로 열어주세요.
        </Notice>
      )}
      <Button full disabled={busy || on !== true} onClick={onLogin}>
        구글로 로그인
      </Button>
    </div>
  );
}

/** 닉네임 보기와 바꾸기 */
function Nickname({ account, onStarted }: { account: string; onStarted: () => void }) {
  const [name, setName] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (account === "loading" || account === "none") return;
    let alive = true;
    void (async () => {
      const token = await getExistingAccessToken();
      const res = await fetch("/api/me", { headers: token ? { authorization: `Bearer ${token}` } : {} }).catch(() => null);
      const json = await res?.json().catch(() => null);
      if (alive && json?.ok) setName(json.nickname);
    })();
    return () => {
      alive = false;
    };
  }, [account]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const checked = validateNickname(value);
    if (!checked.ok) return setError(checked.error);
    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "content-type": "application/json", authorization: `Bearer ${token ?? ""}` },
        body: JSON.stringify({ nickname: checked.value }),
      });
      const json = await res.json();
      if (!json.ok) return setError(json.message);
      setName(json.nickname);
      setOpen(false);
      if (account === "none") onStarted();
    } catch {
      setError("인터넷 연결을 확인하고 다시 시도해주세요.");
    } finally {
      setBusy(false);
    }
  }

  if (open) {
    return (
      <form onSubmit={submit} className="space-y-3">
        <TextField
          label="닉네임"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(undefined);
          }}
          hint={`${NICKNAME_MIN}~${NICKNAME_MAX}자 · 내 화면에만 보여요`}
          error={error}
          autoComplete="off"
          autoFocus
        />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "저장 중이에요" : "저장"}
          </Button>
        </div>
      </form>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-caption text-text-soft">닉네임</p>
        <p className="truncate text-heading font-extrabold text-basalt" data-testid="nickname">
          {name ?? "탐험가"}
        </p>
      </div>
      <Button
        variant="secondary"
        disabled={account === "loading"}
        icon={<Pencil aria-hidden size={16} strokeWidth={2.4} />}
        onClick={() => {
          setValue(name ?? "");
          setError(undefined);
          setOpen(true);
        }}
      >
        바꾸기
      </Button>
    </div>
  );
}

const LOCATION_TEXT: Record<LocationState, [string, string]> = {
  unknown: ["확인하는 중이에요", ""],
  "needs-consent": ["동의하지 않았어요", "도감을 채우려면 동의가 필요해요. 도감과 지도 구경은 그대로 할 수 있어요."],
  granted: ["동의했어요", "지도에서 내 위치를 보여주고, 사진을 찍을 때 돌하르방 앞인지 확인해요."],
  denied: ["휴대폰이나 브라우저에서 꺼져 있어요", "설정 → 브라우저(사파리·크롬) → 위치를 '허용'으로 바꾼 뒤 새로고침해주세요."],
  unsupported: ["이 기기에서는 쓸 수 없어요", "다른 브라우저나 휴대폰에서 열어주세요."],
};

/** 위치 권한 상태 확인, 다시 동의하기, 동의 취소 */
function LocationCard() {
  const { state, refresh, requestConsent } = useLocationPermission();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [title, detail] = LOCATION_TEXT[state];
  return (
    <Card className="space-y-4" data-testid="location-status">
      <div className="flex gap-3">
        <MapPin aria-hidden size={20} strokeWidth={2.4} className="mt-0.5 shrink-0 text-basalt" />
        <div>
          <h2 className="text-label font-extrabold text-basalt">위치 사용: {title}</h2>
          {detail && <p className="mt-1 text-caption leading-relaxed text-text-soft">{detail}</p>}
        </div>
      </div>
      {state === "needs-consent" && (
        <Button
          full
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setFailed(!(await requestConsent()));
            setBusy(false);
          }}
        >
          {busy ? "위치 확인 중이에요" : "위치 사용에 동의하기"}
        </Button>
      )}
      {failed && state === "needs-consent" && <Notice tone="error" title="위치를 받지 못했어요. 기기의 위치가 켜져 있는지 확인해주세요." />}
      {state === "granted" && (
        <Button
          full
          variant="secondary"
          onClick={() => {
            revokeLocationConsent();
            void refresh();
          }}
        >
          동의 취소하기
        </Button>
      )}
    </Card>
  );
}
