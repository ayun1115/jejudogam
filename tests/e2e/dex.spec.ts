import { expect, test, type Page } from "@playwright/test";

// [예시] 가짜 서버의 EX-001, EX-002 좌표 (바다 위)
const HERE = { latitude: 33.05, longitude: 126.4, accuracy: 10 };
const FAKE = "http://127.0.0.1:54329";

const slot = (page: Page, no: string) => page.getByRole("link", { name: new RegExp(`^${no}번`) });

async function consent(page: Page) {
  await page.context().grantPermissions(["geolocation", "camera"]);
  await page.context().setGeolocation(HERE);
  await page.getByRole("button", { name: "동의하고 위치 켜기" }).click();
}

async function shootAndSubmit(page: Page) {
  await page.getByRole("button", { name: "카메라 열기" }).click();
  await expect(page.getByText(/위치 정확도/)).toBeVisible();
  await page.waitForFunction(() => (document.querySelector("video")?.videoWidth ?? 0) > 0);
  await page.getByRole("button", { name: "사진 찍기" }).click();
  await page.getByRole("button", { name: "이 사진으로 등록" }).click();
  await expect(page.getByTestId("capture-done")).toBeVisible();
}

test("처음에는 모든 칸이 ???이고, 이름이 서버에서 오지 않는다", async ({ page }) => {
  const api = page.waitForResponse("**/api/dex");
  await page.goto("/");
  expect(await (await api).text()).not.toContain("통칭");
  await expect(page.getByText("???")).toHaveCount(3);
  await expect(page.getByTestId("progress")).toContainText("0/3");

  await page.getByRole("button", { name: "예시 B" }).click();
  await expect(page.getByText("???")).toHaveCount(1);

  await slot(page, "003").click();
  await expect(page.getByRole("heading", { name: "???" })).toBeVisible();
  await expect(page.getByText("유래·역사")).toHaveCount(0);
  await page.screenshot({ path: "test-results/locked.png" });
});

test("위치에 동의하지 않으면 등록이 막히고, 갤러리 업로드가 없다", async ({ page }) => {
  await page.goto("/capture?id=EX-001");
  await expect(page.getByTestId("register-blocked")).toBeDisabled();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
});

test("멀리 있으면 등록되지 않는다", async ({ page }) => {
  await page.goto("/capture?id=EX-003");
  await consent(page);
  await page.getByRole("button", { name: "카메라 열기" }).click();
  await page.waitForFunction(() => (document.querySelector("video")?.videoWidth ?? 0) > 0);
  await page.getByRole("button", { name: "사진 찍기" }).click();
  await page.getByRole("button", { name: "이 사진으로 등록" }).click();
  await expect(page.getByText("아직 멀어요, 더 가까이 가보세요", { exact: true })).toBeVisible();
});

test("찍어서 채우고, 별명을 붙이고, 사진을 바꾼다", async ({ page, request }) => {
  await page.goto("/");
  await slot(page, "002").click();
  // 못 찾은 카드에서는 바로 찍지 않고 지도로 안내해요
  await expect(page.getByRole("link", { name: "지도에서 찾기" })).toHaveAttribute("href", "/map?id=EX-002");
  await page.goto("/capture?id=EX-002");
  await consent(page);
  await shootAndSubmit(page);

  // 상세 카드
  await page.getByRole("link", { name: "카드 보기" }).click();
  await expect(page.getByRole("heading", { name: "[예시] 정식 이름" })).toBeVisible();
  await expect(page.getByText("[예시] 통칭 EX-002")).toBeVisible();
  await expect(page.getByText("처음 등록한 날")).toBeVisible();
  const photo = page.getByRole("img", { name: /내가 찍은/ });
  await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  const firstSrc = (await photo.getAttribute("src"))!;
  await page.screenshot({ path: "test-results/card.png", fullPage: true });

  // 별명: 금칙어는 막히고, 알맞은 별명은 저장
  await page.getByRole("button", { name: "별명 붙이기" }).click();
  await page.getByLabel("별명").fill("병 신");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByText(/쓸 수 없는 말/)).toBeVisible();
  await page.getByLabel("별명").fill("우리 동네 하르방");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByRole("heading", { name: "우리 동네 하르방" })).toBeVisible();
  await expect(page.getByText("원래 이름: [예시] 정식 이름")).toBeVisible();

  // 도감 칸에도 바로 반영
  await page.getByRole("link", { name: "도감", exact: true }).first().click();
  await expect(slot(page, "002")).toContainText("우리 동네 하르방");
  await expect(page.getByTestId("progress")).toContainText("1/3");
  await page.screenshot({ path: "test-results/dex.png" });

  // 사진 바꾸기: 다시 현장 촬영 → 예전 사진은 지워지고 별명은 남음
  await slot(page, "002").click();
  await page.getByRole("link", { name: "사진 바꾸기" }).click();
  await shootAndSubmit(page);
  await expect(page.getByText("사진을 바꿨어요")).toBeVisible();
  await page.getByRole("link", { name: "카드 보기" }).click();
  await expect(photo).not.toHaveAttribute("src", firstSrc);
  await expect(page.getByRole("heading", { name: "우리 동네 하르방" })).toBeVisible();
  expect((await request.get(firstSrc)).status()).toBe(404);
  const mine = firstSrc.split("/public-fake/")[1].split("/")[0];
  const files: string[] = await (await request.get(`${FAKE}/__files`)).json();
  expect(files.filter((f) => f.startsWith(mine))).toHaveLength(1);

  // 별명 지우기
  await page.getByRole("button", { name: "별명 바꾸기" }).click();
  await page.getByRole("button", { name: "별명 지우고 원래 이름으로" }).click();
  await expect(page.getByRole("heading", { name: "[예시] 정식 이름" })).toBeVisible();
});

test("별명 API는 서버에서도 검사한다", async ({ page, request }) => {
  expect((await request.patch("/api/dex/EX-001", { data: { alias: "별명" } })).status()).toBe(401);
  expect((await request.get("/api/dex", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  expect((await request.get("/api/dex/NOPE")).status()).toBe(404);

  const user = await (await request.post(`${FAKE}/auth/v1/signup`, { data: {} })).json();
  const headers = { authorization: `Bearer ${user.access_token}` };
  expect((await request.patch("/api/dex/EX-001", { headers, data: { alias: "병신" } })).status()).toBe(422);
  // 아직 채우지 않은 돌하르방에는 별명을 붙일 수 없어요
  expect((await request.patch("/api/dex/EX-001", { headers, data: { alias: "별명" } })).status()).toBe(404);
  await page.goto("/card?id=NOPE");
  await expect(page.getByText("도감에 없는 돌하르방이에요.")).toBeVisible();
});

test("특징이 있는 돌하르방은 미등록 상태에서 전용 실루엣이 보인다", async ({ page }) => {
  const hidden = { id: "EX-S", no: "001", region: "예시", found: false, silhouette: "knives" };
  await page.route("**/api/dex", (r) => r.fulfill({ json: { ok: true, entries: [hidden, { ...hidden, id: "EX-T", no: "002", silhouette: undefined }] } }));
  await page.route("**/api/dex/EX-S", (r) => r.fulfill({ json: { ok: true, detail: hidden } }));
  const image = page.waitForResponse("**/silhouettes/knives.svg");
  await page.goto("/");
  await expect(page.getByTestId("silhouette-knives")).toHaveCount(1);
  expect((await image).status()).toBe(200);
  await page.getByRole("link", { name: /001번/ }).click();
  await expect(page.getByRole("heading", { name: "???" })).toBeVisible();
  await expect(page.getByTestId("silhouette-knives").filter({ visible: true })).toHaveCount(1);
});

test("찾은 칸은 실루엣이 사라지고 사진이 카드를 채운다", async ({ page }) => {
  const base = { region: "예시", isDemo: false };
  const entries = [
    { ...base, id: "EX-S", no: "001", found: true, name: "[예시] 이름", photoUrl: "/examples/example-photo.svg" },
    { ...base, id: "EX-T", no: "002", found: false, silhouette: "knives" },
  ];
  await page.route("**/api/dex", (r) => r.fulfill({ json: { ok: true, entries } }));
  await page.goto("/");
  const photo = page.getByTestId("slot-photo");
  await expect(photo.locator("img")).toBeVisible();
  await expect(page.getByTestId("silhouette-knives")).toHaveCount(1);
  const card = await page.getByRole("link", { name: /001번/ }).boundingBox();
  const box = await photo.boundingBox();
  expect(Math.round(box!.width)).toBe(Math.round(card!.width));
});
