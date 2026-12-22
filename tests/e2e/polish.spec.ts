import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { ALONE, readyToCapture, shootFromMap } from "./helpers";

const hidden = (n: number, hints?: object) => ({ id: `EX-${n}`, no: `00${n}`, region: "예시", found: false, ...(hints && { hints }) });
const mockDex = (page: Page, entries: object[]) => page.route("**/api/dex", (r) => r.fulfill({ json: { ok: true, entries } }));

test("가까운 하르방 찾기: 동의가 없으면 안내 먼저, 있으면 바로 지도로 간다", async ({ page, context }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "가까운 하르방 찾기" });
  const ask = page.getByRole("dialog", { name: "위치 동의 안내" });
  await button.click();
  await expect(ask.getByTestId("location-consent")).toBeVisible();
  await ask.getByRole("button", { name: "닫기" }).click();
  await expect(ask).toBeHidden();
  await button.click();
  await ask.getByRole("button", { name: "위치 없이 지도 보기" }).click();
  await expect(page).toHaveURL(/\/map$/);

  await readyToCapture(page, context);
  await page.goto("/");
  await expect(page.getByRole("progressbar")).toBeVisible();
  await button.click();
  await expect(page).toHaveURL(/\/map$/);
});

test("저장 안내는 첫 수집 뒤 한 번만 나오고, 도감을 파일로 내보낼 수 있다", async ({ page, context }) => {
  await readyToCapture(page, context);
  await context.setGeolocation(ALONE);
  await page.goto("/map");
  await shootFromMap(page);
  const note = page.getByTestId("save-note");
  await expect(note).toContainText("브라우저 데이터를 지우면");
  await note.getByRole("button", { name: "알겠어요" }).click();
  await expect(note).toHaveCount(0);

  await page.goto("/map");
  await shootFromMap(page);
  await page.getByTestId("capture-choose").getByRole("button", { name: /사진 바꾸기/ }).click();
  await expect(page.getByTestId("capture-done")).toBeVisible();
  await expect(note).toHaveCount(0);

  // 카드를 이미지로 저장
  await page.getByRole("link", { name: "카드 보기" }).click();
  const image = page.waitForEvent("download");
  await page.getByRole("button", { name: "이미지 저장" }).click();
  expect((await image).suggestedFilename()).toMatch(/^jejudogam-\d+\.jpg$/);
  await (await image).saveAs("test-results/share-card.jpg");

  await page.goto("/me");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "도감 내보내기" }).click();
  const saved = JSON.parse(readFileSync(await (await file).path(), "utf8"));
  expect(saved).toMatchObject({ app: "제주도감", found: 1 });
  expect(JSON.stringify(saved)).not.toMatch(/lat|lng|http/);
});

test("힌트와 입문용은 채운 값만 보인다", async ({ page }) => {
  await mockDex(page, [hidden(1, { difficulty: "쉬움", area: "예시읍", transit: "가능", beginner: true }), hidden(2)]);
  await page.goto("/");
  await expect(page.getByTestId("beginners").getByRole("link")).toHaveCount(1);
  await expect(page.getByTestId("slot-hints")).toHaveCount(2); // 입문용 칸과 목록 칸
  await expect(page.getByTestId("slot-hints").first()).toHaveText(/난이도 쉬움.*예시읍.*대중교통 가능/);
  await page.screenshot({ path: "test-results/hints.png", fullPage: true });

  await page.unroute("**/api/dex");
  await mockDex(page, [hidden(1), hidden(2)]);
  await page.reload();
  await expect(page.getByRole("link", { name: /001번/ })).toBeVisible();
  await expect(page.getByTestId("beginners")).toHaveCount(0);
  await expect(page.getByTestId("slot-hints")).toHaveCount(0);
});
