import { expect, test, type Page } from "@playwright/test";

// 지도에서 바로 찍기: 어떤 돌하르방인지 고르지 않아도 GPS로 찾아요.
// [예시] 가짜 서버: EX-001 과 EX-002 는 같은 자리, EX-003 은 멀리 떨어져 혼자 있어요 (모두 바다 위)
const TWINS = { latitude: 33.05, longitude: 126.4, accuracy: 10 };
const ALONE = { latitude: 33.2, longitude: 126.4, accuracy: 10 };

test.beforeEach(async ({ page, context }) => {
  await page.route("https://tiles.openfreemap.org/**", (r) =>
    r.fulfill({
      json: {
        version: 8,
        sources: { openmaptiles: { type: "vector", tiles: [], maxzoom: 14 } },
        layers: [{ id: "background", type: "background", paint: { "background-color": "#fff" } }],
      },
    }),
  );
  await context.grantPermissions(["geolocation", "camera"]);
  await page.addInitScript(() => localStorage.setItem("jejudogam.locationConsent", "yes"));
});

/** 지도의 카메라 버튼 → 카메라가 저절로 열림 → 찍기 → 보내기 */
async function shootFromMap(page: Page) {
  await page.getByRole("link", { name: "돌하르방 찍기" }).click();
  await expect(page.getByText(/위치 정확도/)).toBeVisible();
  await page.waitForFunction(() => [...document.querySelectorAll("video")].some((v) => v.videoWidth > 0));
  await page.getByRole("button", { name: "사진 찍기" }).click();
  await expect(page.getByTestId("ai-notice")).toContainText("구글 AI(Gemini)로 보내"); // 보내기 전에 알려요
  const answer = page.waitForResponse("**/api/capture/submit");
  await page.getByRole("button", { name: "이 사진으로 등록" }).click();
  return (await answer).text();
}

test("혼자 있는 돌하르방은 찍기만 하면 GPS로 찾아 채우고, 다시 찍으면 바꾸기 전에 물어본다", async ({ page, context }) => {
  await context.setGeolocation(ALONE);
  await page.goto("/map");
  await expect(page.getByText("근처에 있어요! 보이면 찍어주세요")).toBeVisible();
  await shootFromMap(page);
  await expect(page.getByTestId("capture-done")).toContainText("도감을 채웠어요");
  await expect(page.getByTestId("capture-done")).toContainText("EX-003");

  await page.getByRole("link", { name: "지도로 돌아가기" }).click();
  await expect(page.getByText("근처에 있어요! 보이면 찍어주세요")).toHaveCount(0);
  await shootFromMap(page);
  const choose = page.getByTestId("capture-choose");
  await expect(choose).toContainText("이미 수집한 돌하르방이에요");
  await choose.getByRole("button", { name: /사진 바꾸기/ }).click();
  await expect(page.getByTestId("capture-done")).toContainText("사진을 바꿨어요");
});

test("가까이에 여러 개가 있으면 이름을 숨긴 채 고르게 한다", async ({ page, context }) => {
  await context.setGeolocation(TWINS);
  await page.goto("/map");
  expect(await shootFromMap(page)).not.toMatch(/통칭|정식 이름|"lat"/);
  const choose = page.getByTestId("capture-choose");
  await expect(choose).toContainText("어느 돌하르방인가요?");
  await expect(choose.getByRole("button", { name: /이거예요/ })).toHaveCount(2);
  await choose.getByRole("button", { name: /No\. 002/ }).click();
  await expect(page.getByTestId("capture-done")).toContainText("[예시] 정식 이름");
});

test("근처에 도감 돌하르방이 없으면 채우지 않는다", async ({ page, context }) => {
  await context.setGeolocation({ ...ALONE, latitude: 33.4 });
  await page.goto("/map");
  await shootFromMap(page);
  await expect(page.getByText("근처에 도감 돌하르방이 없어요", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "다시 찍기" }).click();
  await expect(page.getByRole("button", { name: "사진 찍기" })).toBeVisible();
});

/** 가짜 AI가 할 대답을 사진 끝에 붙여요 (tests/e2e/fake-supabase.mjs 참고) */
async function aiSays(page: Page, answer: string) {
  await page.addInitScript((says) => {
    const real = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
      real.call(this, (b) => done(b && new Blob([b, `AI:${says}`], { type: b.type })), ...rest);
    };
  }, answer);
}

test("AI가 돌하르방이 아니라고 하면 채우지 않고 다시 찍게 한다", async ({ page, context }) => {
  await aiSays(page, "wall");
  await context.setGeolocation(ALONE);
  await page.goto("/map");
  await shootFromMap(page);
  await expect(page.getByText("돌하르방이 보이지 않아요", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "다시 찍기" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("progressbar")).toHaveAccessibleName("3개 중 0개 수집");
});

test("AI가 기준 사진과 다르다고 하면 채우지 않는다", async ({ page, context }) => {
  await aiSays(page, "none");
  await context.setGeolocation(ALONE);
  await page.goto("/map");
  await shootFromMap(page);
  await expect(page.getByText("다른 돌하르방 같아요", { exact: true })).toBeVisible();
});

test("여러 개가 붙어 있어도 AI가 알아보면 고르지 않고 바로 채운다", async ({ page, context }) => {
  await aiSays(page, "2");
  await context.setGeolocation(TWINS);
  await page.goto("/map");
  await shootFromMap(page);
  const done = page.getByTestId("capture-done");
  await expect(done).toContainText("[예시] 정식 이름");
  await expect(done).toContainText("AI가 사진 속 돌하르방도 확인했어요");
});

test("AI 무료 한도를 다 쓰면 GPS만으로 채우고 건너뛰었다고 알려준다", async ({ page, context }) => {
  await aiSays(page, "limit");
  await context.setGeolocation(ALONE);
  await page.goto("/map");
  await shootFromMap(page);
  await expect(page.getByTestId("capture-done")).toContainText("건너뛰었어요");
});
