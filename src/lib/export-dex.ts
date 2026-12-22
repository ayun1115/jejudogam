// 도감 내보내기: 내가 채운 칸만 파일 한 개로 만들어요. 사진과 위치는 넣지 않아요.
import type { DexEntry } from "./dex";

export function toExport(entries: readonly DexEntry[], now: Date) {
  const found = entries.filter((e) => e.found);
  return {
    app: "제주도감",
    exportedAt: now.toISOString(),
    total: entries.length,
    found: found.length,
    collections: found.map((e) => ({
      id: e.id,
      no: e.no,
      name: e.name,
      region: e.region,
      collectedAt: e.collectedAt,
      demo: e.isDemo,
    })),
  };
}
