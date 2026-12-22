"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import type { DexEntry } from "@/lib/dex";
import { downloadBlob } from "@/lib/download";
import { toExport } from "@/lib/export-dex";
import { getExistingAccessToken } from "@/lib/supabase/browser";

/** 백업: 내가 채운 도감 기록을 파일로 내려받아요 */
export function ExportDex() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const token = await getExistingAccessToken();
      const json = await (await fetch("/api/dex", { headers: token ? { authorization: `Bearer ${token}` } : {} })).json();
      if (!json.ok) throw new Error();
      const data = toExport(json.entries as DexEntry[], new Date());
      if (data.found === 0) return setMessage({ tone: "info", text: "아직 채운 칸이 없어서 내보낼 기록이 없어요." });
      const file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      downloadBlob(file, `jejudogam-${data.exportedAt.slice(0, 10)}.json`);
      setMessage({ tone: "info", text: `${data.found}개 기록을 파일로 만들었어요.` });
    } catch {
      setMessage({ tone: "error", text: "도감을 내보내지 못했어요. 잠시 후 다시 시도해주세요." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4" data-testid="export-dex">
      <div className="flex gap-3">
        <Download aria-hidden size={20} strokeWidth={2.4} className="mt-0.5 shrink-0 text-basalt" />
        <div>
          <h2 className="text-label font-extrabold text-basalt">백업·내보내기</h2>
          <p className="mt-1 text-caption leading-relaxed text-text-soft">
            찾은 돌하르방의 번호, 이름, 날짜를 파일(JSON)로 저장해요. 사진은 들어 있지 않으니 카드의 &lsquo;이미지 저장&rsquo;으로 따로
            보관해주세요.
          </p>
        </div>
      </div>
      <Button full variant="secondary" disabled={busy} onClick={() => void save()}>
        {busy ? "만드는 중이에요" : "도감 내보내기"}
      </Button>
      {message && <Notice tone={message.tone} title={message.text} />}
    </Card>
  );
}
