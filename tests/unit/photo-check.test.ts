import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildPhotoRequest, checkPhoto, isPhotoCheckOn, readPhotoAnswer } from "@/lib/server/photo-check";

// 진짜 Gemini는 부르지 않아요. 대답을 흉내 내서 우리 쪽 판단만 확인해요.
const jpg = (n: number) => new Uint8Array([0xff, 0xd8, 0xff, n]);
const said = (o: unknown, status = "completed") => ({
  status,
  steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: JSON.stringify(o) }] }],
});
const withRef = (id: string) => ({ id, loadRef: async () => jpg(1) });
const noRef = (id: string) => ({ id, loadRef: null });

const fetchMock = vi.fn();
const reply = (o: unknown) => fetchMock.mockResolvedValue(Response.json(said(o)));
const sent = () => JSON.parse(fetchMock.mock.calls[0][1].body);

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("GEMINI_API_URL", "");
  vi.stubGlobal("fetch", fetchMock.mockReset());
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AI에게 보내는 내용", () => {
  it("기록을 남기지 않게 하고, 돌하르방 id는 보내지 않아요", async () => {
    reply({ statue: true, match: "1" });
    await checkPhoto(jpg(0), [withRef("SECRET-ID")]);
    expect(sent().store).toBe(false);
    expect(fetchMock.mock.calls[0][1].body).not.toContain("SECRET-ID");
    expect(fetchMock.mock.calls[0][0]).toBe("https://generativelanguage.googleapis.com/v1beta/interactions");
    expect(sent().input.filter((x: { type: string }) => x.type === "image")).toHaveLength(2);
  });
  it("기준 사진이 없으면 비교는 묻지 않아요", () => {
    const schema = buildPhotoRequest(jpg(0), []).response_format.schema;
    expect(Object.keys(schema.properties)).toEqual(["statue"]);
  });
  it("키가 비어 있으면 꺼져 있어요", () => {
    expect(isPhotoCheckOn()).toBe(true);
    vi.stubEnv("GEMINI_API_KEY", " ");
    expect(isPhotoCheckOn()).toBe(false);
  });
});

describe("AI의 대답 읽기", () => {
  it("약속한 모양만 받아요", () => {
    expect(readPhotoAnswer(said({ statue: true, match: "2" }), 2)).toEqual({ statue: true, match: 1 });
    for (const bad of [said({ statue: true, match: "3" }), said({ match: "1" }), said("네"), said({ statue: true, match: "1" }, "incomplete"), {}, null]) {
      expect(readPhotoAnswer(bad, 2)).toBeNull();
    }
  });
});

describe("GPS 후보와 AI 대답 합치기", () => {
  it("알아보면 그 하나, 모르겠으면 후보 그대로", async () => {
    reply({ statue: true, match: "2" });
    expect(await checkPhoto(jpg(0), [withRef("a"), withRef("b")])).toEqual({ ok: true, ids: ["b"], check: "ok" });
    reply({ statue: true, match: "unsure" });
    expect(await checkPhoto(jpg(0), [withRef("a"), withRef("b")])).toEqual({ ok: true, ids: ["a", "b"], check: "ok" });
  });
  it("돌하르방이 없거나 모두와 다르면 채우지 않아요", async () => {
    reply({ statue: false, match: "none" });
    expect(await checkPhoto(jpg(0), [withRef("a")])).toEqual({ ok: false, reason: "not_statue" });
    reply({ statue: true, match: "none" });
    expect(await checkPhoto(jpg(0), [withRef("a")])).toEqual({ ok: false, reason: "different_statue" });
  });
  it("기준 사진이 하나라도 없거나 못 읽으면 비교하지 않아요", async () => {
    const broken = { id: "c", loadRef: async () => null };
    for (const other of [noRef("b"), broken]) {
      fetchMock.mockReset();
      reply({ statue: true });
      expect(await checkPhoto(jpg(0), [withRef("a"), other])).toMatchObject({ ok: true, check: "ok" });
      expect(sent().input.filter((x: { type: string }) => x.type === "image")).toHaveLength(1);
    }
  });
  it("한도를 넘거나 연결이 안 되면 GPS만으로 판단해요", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: { code: "quota_exceeded" } }, { status: 429 }));
    expect(await checkPhoto(jpg(0), [withRef("a")])).toEqual({ ok: true, ids: ["a"], check: "skipped" });
    fetchMock.mockRejectedValue(new TypeError("network"));
    expect(await checkPhoto(jpg(0), [withRef("a")])).toEqual({ ok: true, ids: ["a"], check: "skipped" });
  });
});
