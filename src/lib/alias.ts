import { BANNED_WORDS } from "./banned-words";
import { ALIAS_MAX, ALIAS_MIN } from "./constants";

export type AliasResult = { ok: true; value: string } | { ok: false; error: string };

// 한글, 영문, 숫자, 공백과 이름에 흔히 쓰는 기호만 허용
const ALLOWED = /^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 .,!?~()·_-]+$/;

/** 금칙어가 들어 있는지 (띄어쓰기·숫자·기호를 빼고 비교) */
export function hasBannedWord(input: string): boolean {
  const plain = input
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-z]/g, "");
  return BANNED_WORDS.some((w) => plain.includes(w));
}

/** 별명 검사: 앞뒤 공백 제거, 연속 공백은 하나로, 1~20자, 허용 문자, 금칙어 */
export function validateAlias(input: string): AliasResult {
  // NFC: 아이폰·맥에서 자음·모음이 따로 저장되는 한글을 한 글자로 합쳐요
  const value = input.normalize("NFC").trim().replace(/\s+/g, " ");
  const length = [...value].length;
  if (length < ALIAS_MIN) return { ok: false, error: "별명을 입력해주세요." };
  if (length > ALIAS_MAX) return { ok: false, error: `${ALIAS_MAX}자 이하로 입력해주세요.` };
  if (!ALLOWED.test(value)) return { ok: false, error: "한글, 영문, 숫자와 간단한 기호만 쓸 수 있어요." };
  if (hasBannedWord(value)) return { ok: false, error: "쓸 수 없는 말이 들어 있어요. 다른 별명을 지어주세요." };
  return { ok: true, value };
}
