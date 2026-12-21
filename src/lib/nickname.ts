import { NICKNAME_MAX, NICKNAME_MIN } from "./constants";

export type NicknameResult = { ok: true; value: string } | { ok: false; error: string };

// 한글, 영문, 숫자, 공백만 허용
const ALLOWED = /^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 ]+$/;

/** 닉네임 검사: 앞뒤 공백 제거, 연속 공백은 하나로, 2~12자, 허용 문자만 */
export function validateNickname(input: string): NicknameResult {
  const value = input.trim().replace(/\s+/g, " ");
  const length = [...value].length;
  if (length < NICKNAME_MIN) return { ok: false, error: `${NICKNAME_MIN}자 이상 입력해주세요.` };
  if (length > NICKNAME_MAX) return { ok: false, error: `${NICKNAME_MAX}자 이하로 입력해주세요.` };
  if (!ALLOWED.test(value)) return { ok: false, error: "한글, 영문, 숫자, 공백만 쓸 수 있어요." };
  return { ok: true, value };
}

/** 처음 들어왔을 때 자동으로 붙는 닉네임 (예: 탐험가1234) */
export function defaultNickname(random: () => number = Math.random): string {
  const n = Math.floor(random() * 10000);
  return `탐험가${String(n).padStart(4, "0")}`;
}
