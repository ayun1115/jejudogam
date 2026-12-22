"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";

/** 부모 칸을 꽉 채우는 사진. 불러오지 못하면 깨진 그림 대신 안내를 보여줘요. */
export function PhotoImage({ src, alt, failText }: { src: string | null; alt: string; failText?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted px-4 text-center text-label text-text-soft">
        <ImageOff aria-hidden size={24} strokeWidth={2.2} />
        {failText ?? <span className="sr-only">사진을 불러오지 못했어요</span>}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 사용자 사진(잠깐만 열리는 주소)이라 기본 img 사용
    <img
      src={src}
      alt={alt}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
