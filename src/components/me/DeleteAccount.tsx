"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { getBrowserSupabase, getExistingAccessToken } from "@/lib/supabase/browser";

/** 회원탈퇴: 무엇이 지워지는지 알려주고, 한 번 더 확인한 뒤에만 지워요 */
export function DeleteAccount({ loggedIn, onDeleted }: { loggedIn: boolean; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const label = loggedIn ? "회원탈퇴" : "내 기록 모두 지우기";

  async function remove() {
    setBusy(true);
    setError(undefined);
    try {
      const token = await getExistingAccessToken();
      const res = await fetch("/api/me", { method: "DELETE", headers: { authorization: `Bearer ${token ?? ""}` } });
      const json = await res.json();
      if (!json.ok) return setError(json.message);
      await getBrowserSupabase()?.auth.signOut({ scope: "local" });
      onDeleted();
    } catch {
      setError("인터넷 연결을 확인하고 다시 시도해주세요.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button full variant="ghost" className="text-text-soft" onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }
  return (
    <Card className="space-y-4" data-testid="delete-account">
      <h2 className="text-body font-extrabold text-basalt">정말 모두 지울까요?</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-label text-text marker:text-line">
        <li>지워져요: 수집 기록, 별명, 내가 찍은 사진, 닉네임{loggedIn && ", 구글 로그인 연결"}</li>
        <li>남아요: 내가 보낸 제보. 누가 보냈는지는 처음부터 제보에 적지 않아서, 나와 이어지지 않아요.</li>
        <li>지운 뒤에는 되돌릴 수 없어요.</li>
      </ul>
      <label className="tap flex items-center gap-3 text-label font-bold text-basalt">
        <input type="checkbox" className="size-5 accent-basalt" checked={sure} onChange={(e) => setSure(e.target.checked)} />
        되돌릴 수 없다는 것을 확인했어요
      </label>
      {error && <Notice tone="error" title={error} />}
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={busy} onClick={() => { setOpen(false); setSure(false); }}>
          취소
        </Button>
        <Button disabled={!sure || busy} onClick={() => void remove()}>
          {busy ? "지우는 중이에요" : "모두 지우기"}
        </Button>
      </div>
    </Card>
  );
}
