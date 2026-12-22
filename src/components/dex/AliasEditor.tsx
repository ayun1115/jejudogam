"use client";

import { Pencil } from "lucide-react";
import { useLayoutEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { validateAlias } from "@/lib/alias";
import { ALIAS_MAX } from "@/lib/constants";
import { getExistingAccessToken } from "@/lib/supabase/browser";

/** 별명 붙이기: 내 도감에서만 보여요. 원래 이름은 카드에 계속 남아요. */
export function AliasEditor({
  id,
  alias,
  baseName,
  onSaved,
}: {
  id: string;
  alias: string | null;
  baseName: string;
  onSaved: (alias: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  // 다른 화면으로 가면 입력창을 닫아요
  useLayoutEffect(() => () => setOpen(false), []);

  async function save(next: string | null) {
    setBusy(true);
    setError(undefined);
    try {
      const token = await getExistingAccessToken();
      const res = await fetch(`/api/dex/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", authorization: `Bearer ${token ?? ""}` },
        body: JSON.stringify({ alias: next }),
      });
      const json = await res.json();
      if (!json.ok) return setError(json.message ?? "잠시 후 다시 시도해주세요.");
      onSaved(json.alias);
      setOpen(false);
    } catch {
      setError("인터넷 연결을 확인하고 다시 시도해주세요.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const checked = validateAlias(value);
    if (!checked.ok) return setError(checked.error);
    void save(checked.value);
  }

  if (!open) {
    return (
      <Button
        full
        variant="secondary"
        icon={<Pencil aria-hidden size={18} strokeWidth={2.4} />}
        onClick={() => {
          setValue(alias ?? "");
          setError(undefined);
          setOpen(true);
        }}
      >
        {alias ? "별명 바꾸기" : "별명 붙이기"}
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-card bg-surface p-5 shadow-soft">
      <TextField
        label="별명"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setError(undefined);
        }}
        placeholder={baseName}
        hint={`1~${ALIAS_MAX}자 · 내 도감에서만 보여요`}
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
      {alias && (
        <Button full variant="ghost" disabled={busy} onClick={() => void save(null)}>
          별명 지우고 원래 이름으로
        </Button>
      )}
    </form>
  );
}
