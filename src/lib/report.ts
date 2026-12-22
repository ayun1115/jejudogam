// 제보 내용 검사 — 화면과 서버가 같은 규칙을 써요
import { hasBannedWord } from "./alias";
import { REPORT_MAX_ACCURACY_M, REPORT_NAME_MAX, REPORT_TEXT_MAX } from "./constants";
import type { LatLng } from "./geo";
import { isInJeju } from "./map-config";

export type ReportKind = "new" | "correction";
export type ReportText = { kind: ReportKind; name: string; description: string; targetId: string };

const clean = (s: string) => s.normalize("NFC").replace(/\r\n?/g, "\n").trim();

/** 글자 검사. 고칠 것이 있으면 어느 칸인지와 이유를 알려줘요. */
export function checkReportText(input: ReportText): { ok: true; value: ReportText } | { ok: false; field: "name" | "description" | "targetId"; error: string } {
  const value = { ...input, name: clean(input.name), description: clean(input.description) };
  if (value.kind === "correction") {
    if (!value.targetId) return { ok: false, field: "targetId", error: "어느 돌하르방인지 골라주세요." };
    value.name = "";
  } else {
    value.targetId = "";
    if (!value.name) return { ok: false, field: "name", error: "돌하르방 이름이나 부르고 싶은 이름을 적어주세요." };
    if ([...value.name].length > REPORT_NAME_MAX) return { ok: false, field: "name", error: `${REPORT_NAME_MAX}자 이하로 적어주세요.` };
    if (hasBannedWord(value.name)) return { ok: false, field: "name", error: "쓸 수 없는 말이 들어 있어요." };
  }
  if ([...value.description].length > REPORT_TEXT_MAX) return { ok: false, field: "description", error: `${REPORT_TEXT_MAX}자 이하로 적어주세요.` };
  return { ok: true, value };
}

/** 제보할 위치 검사. 괜찮으면 null, 아니면 이유. */
export function checkReportFix(fix: LatLng & { accuracyM: number }): string | null {
  if (![fix.lat, fix.lng, fix.accuracyM].every(Number.isFinite)) return "위치를 받지 못했어요. 다시 시도해주세요.";
  if (!isInJeju(fix)) return "제주도 안에서만 제보할 수 있어요.";
  if (fix.accuracyM > REPORT_MAX_ACCURACY_M) return "위치가 아직 정확하지 않아요. 하늘이 보이는 곳에서 다시 시도해주세요.";
  return null;
}
