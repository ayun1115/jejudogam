"use client";

import { Download, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { downloadBlob } from "@/lib/download";
import { brand, colors } from "@/lib/tokens";

const W = 1080;
const PHOTO_H = 1080;
const H = 1350;
const PAD = 64;

const noChange = () => () => {};
/** 이 기기가 사진 파일 공유를 할 수 있는지 (안 되면 저장 버튼만 보여줘요) */
const canShareFiles = () =>
  typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([], "a.jpg", { type: "image/jpeg" })] });

/** 사진 + 번호 + 이름을 한 장으로 그려요. 위치는 넣지 않아요. */
async function drawCard(photoUrl: string, no: string, name: string): Promise<File> {
  const res = await fetch(photoUrl);
  if (!res.ok) throw new Error("photo");
  const photo = await createImageBitmap(await res.blob());
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.fillStyle = colors.surface;
  c.fillRect(0, 0, W, H);
  // 사진은 빈 곳 없이 채우고, 넘치는 부분은 가운데를 기준으로 잘라요
  const s = Math.max(W / photo.width, PHOTO_H / photo.height);
  const [w, h] = [W / s, PHOTO_H / s];
  c.drawImage(photo, (photo.width - w) / 2, (photo.height - h) / 2, w, h, 0, 0, W, PHOTO_H);

  const font = (size: number) => `800 ${size}px ${getComputedStyle(document.body).fontFamily}`;
  await document.fonts.load(font(40), name + brand.name).catch(() => []);
  c.font = font(40);
  c.fillStyle = colors.textSoft;
  c.fillText(`No. ${no}`, PAD, PHOTO_H + 92);
  c.textAlign = "right";
  c.fillText(brand.name, W - PAD, PHOTO_H + 92);
  c.textAlign = "left";
  c.fillStyle = colors.basalt;
  let size = 88;
  do c.font = font(size);
  while (c.measureText(name).width > W - PAD * 2 && (size -= 4) > 36);
  c.fillText(name, PAD, PHOTO_H + 200);

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
  if (!blob) throw new Error("blob");
  return new File([blob], `jejudogam-${no}.jpg`, { type: "image/jpeg" });
}

/** 채운 카드를 이미지로 저장하거나 다른 앱으로 보내요 */
export function ShareCard({ photoUrl, no, name }: { photoUrl: string; no: string; name: string }) {
  const shareable = useSyncExternalStore(noChange, canShareFiles, () => false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);

  async function run(share: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      const file = await drawCard(photoUrl, no, name);
      if (share) {
        try {
          await navigator.share({ files: [file], title: `${brand.name} · ${name}` });
          return;
        } catch (e) {
          if ((e as DOMException).name === "AbortError") return; // 공유 창을 닫은 경우
        }
      }
      downloadBlob(file, file.name);
      setMessage({ tone: "info", text: share ? "공유 창을 열지 못해서 이미지로 저장했어요." : "이미지로 저장했어요." });
    } catch {
      setMessage({ tone: "error", text: "이미지를 만들지 못했어요. 잠시 후 다시 시도해주세요." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        {shareable && (
          <Button full disabled={busy} icon={<Share2 aria-hidden size={18} strokeWidth={2.4} />} onClick={() => void run(true)}>
            공유하기
          </Button>
        )}
        <Button full variant="secondary" disabled={busy} icon={<Download aria-hidden size={18} strokeWidth={2.4} />} onClick={() => void run(false)}>
          이미지 저장
        </Button>
      </div>
      {message && <Notice tone={message.tone} title={message.text} />}
    </div>
  );
}
