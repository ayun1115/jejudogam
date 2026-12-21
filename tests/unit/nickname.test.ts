import { describe, expect, it } from "vitest";
import { defaultNickname, validateNickname } from "@/lib/nickname";

describe("validateNickname (닉네임 검사)", () => {
  it("앞뒤 공백을 지우고 통과", () => {
    expect(validateNickname("  하르방  ")).toEqual({ ok: true, value: "하르방" });
  });

  it("연속 공백은 하나로", () => {
    expect(validateNickname("돌   하르방")).toEqual({ ok: true, value: "돌 하르방" });
  });

  it("너무 짧거나 길면 거부", () => {
    expect(validateNickname("a").ok).toBe(false);
    expect(validateNickname("가".repeat(13)).ok).toBe(false);
    expect(validateNickname("가".repeat(12)).ok).toBe(true);
  });

  it("특수문자는 거부", () => {
    expect(validateNickname("<script>").ok).toBe(false);
    expect(validateNickname("하르방!").ok).toBe(false);
  });
});

describe("defaultNickname", () => {
  it("탐험가 + 4자리 숫자", () => {
    expect(defaultNickname(() => 0.0421)).toBe("탐험가0421");
    expect(defaultNickname()).toMatch(/^탐험가\d{4}$/);
  });
});
