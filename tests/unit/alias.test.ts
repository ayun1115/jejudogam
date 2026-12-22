import { describe, expect, it } from "vitest";
import { hasBannedWord, validateAlias } from "@/lib/alias";

describe("별명 검사", () => {
  it("1자부터 20자까지 돼요", () => {
    expect(validateAlias("돌")).toEqual({ ok: true, value: "돌" });
    expect(validateAlias("가".repeat(20)).ok).toBe(true);
    expect(validateAlias("가".repeat(21)).ok).toBe(false);
    expect(validateAlias("   ").ok).toBe(false);
  });
  it("앞뒤 공백은 지우고 연속 공백은 하나로", () => {
    expect(validateAlias("  우리  동네 하르방 ")).toEqual({ ok: true, value: "우리 동네 하르방" });
  });
  it("자음·모음이 나뉜 한글도 한 글자로 세요", () => {
    expect(validateAlias("하르방".normalize("NFD"))).toEqual({ ok: true, value: "하르방" });
  });
  it("이상한 문자는 막아요", () => {
    expect(validateAlias("<b>하르방</b>").ok).toBe(false);
  });
  it("금칙어는 띄어쓰기·숫자·기호를 끼워도 막아요", () => {
    for (const v of ["병신", "병 신", "병1신", "병.신", "FuCk", "병신".normalize("NFD")]) {
      expect(validateAlias(v).ok, v).toBe(false);
    }
  });
  it("평범한 말은 막지 않아요", () => {
    for (const v of ["새끼 하르방", "시작점 하르방", "웃는 돌 1호", "Hello"]) expect(hasBannedWord(v), v).toBe(false);
  });
});
