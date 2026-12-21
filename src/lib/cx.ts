/** 조건에 따라 class 이름을 이어 붙이는 작은 도구 */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
