import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { ALONE, readyToCapture, shootFromMap, TWINS } from "./helpers";

// 내 정보: 가짜 구글 로그인으로 시험해요 (진짜 구글과 진짜 계정은 쓰지 않아요)
const FAKE = "http://127.0.0.1:54329";
const googleAs = (context: BrowserContext, name: string) => context.addCookies([{ name: "google", value: name, url: FAKE }]);
const unique = () => `t${Date.now()}${Math.floor(Math.random() * 1e6)}`;
const userId = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("jejudogam.auth")!).user.id as string);
const rowsOf = async (page: Page, table: string) => (await page.request.get(`${FAKE}/__rows/${table}`)).json();

test.beforeEach(({ page, context }) => readyToCapture(page, context));

async function collect(page: Page, context: BrowserContext, at: typeof ALONE) {
  await context.setGeolocation(at);
  await page.goto("/map");
  await shootFromMap(page);
}
const login = async (page: Page) => {
  await page.goto("/me");
  await page.getByRole("button", { name: "구글로 로그인" }).click();
};
const expectFound = async (page: Page, n: number) => {
  await page.goto("/");
  await expect(page.getByRole("progressbar")).toHaveAccessibleName(`3개 중 ${n}개 수집`);
};

test("닉네임을 바꾸면 다시 들어와도 남아 있다", async ({ page }) => {
  await page.goto("/me");
  await page.getByRole("button", { name: "바꾸기" }).click();
  await page.getByLabel("닉네임").fill("a");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText("2자 이상 입력해주세요.")).toBeVisible();
  await page.getByLabel("닉네임").fill("한라산 다람쥐");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByTestId("nickname")).toHaveText("한라산 다람쥐");
  await page.reload();
  await expect(page.getByTestId("nickname")).toHaveText("한라산 다람쥐");
});

test("로그인해도 도감이 그대로고, 로그아웃하면 비었다가 다시 로그인하면 돌아온다", async ({ page, context }) => {
  await googleAs(context, unique());
  await collect(page, context, ALONE);
  await login(page);
  await expect(page.getByTestId("account-google")).toContainText("@example.com");
  await expectFound(page, 1);

  await page.goto("/me");
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page.getByText("로그아웃했어요", { exact: false })).toBeVisible();
  await expectFound(page, 0);
  await login(page);
  await expect(page.getByTestId("account-google")).toBeVisible();
  await expectFound(page, 1);
});

test("이미 도감이 있는 구글 계정이면 물어보고 합치며, 먼저 채운 기록을 남긴다", async ({ page, context }) => {
  await googleAs(context, unique());
  await collect(page, context, ALONE);
  await login(page);
  await expect(page.getByTestId("account-google")).toBeVisible();
  const owner = await userId(page);
  const first = (await rowsOf(page, "collections")).find((r: { user_id: string }) => r.user_id === owner);
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page.getByText("로그아웃했어요", { exact: false })).toBeVisible();

  // 로그인하지 않고 같은 것 하나와 새것 하나를 더 모아요
  await collect(page, context, ALONE);
  await collect(page, context, TWINS);
  await page.getByTestId("capture-choose").getByRole("button", { name: /No\. 001/ }).click();
  await expect(page.getByTestId("capture-done")).toBeVisible();
  const guest = await userId(page);

  await login(page);
  await expect(page.getByTestId("ask-merge")).toBeVisible();
  expect(await userId(page)).toBe(guest); // 물어보는 동안 지금 도감은 그대로예요
  await page.getByRole("button", { name: "로그인하고 도감 합치기" }).click();
  await expect(page.getByText("도감을 합쳤어요. 1개를 옮겨 왔어요.")).toBeVisible();
  await expectFound(page, 2);

  const rows: { id: number; user_id: string; dolharubang_id: string; photo_path: string }[] = await rowsOf(page, "collections");
  const mine = rows.filter((r) => r.user_id === owner);
  expect(mine.find((r) => r.dolharubang_id === "EX-003")).toMatchObject({ id: first.id, photo_path: first.photo_path });
  expect(rows.some((r) => r.user_id === guest)).toBe(false);
  const files: string[] = await (await page.request.get(`${FAKE}/__files`)).json();
  expect(files.filter((f) => f.includes(guest))).toEqual([]);
  expect(files.filter((f) => f.startsWith(owner)).sort()).toEqual(mine.map((r) => r.photo_path).sort());
});

test("구글 로그인을 취소해도 지금 도감은 그대로다", async ({ page, context }) => {
  await googleAs(context, "cancel");
  await collect(page, context, ALONE);
  await login(page);
  await expect(page.getByText("구글 로그인을 취소했어요.")).toBeVisible();
  await expect(page).toHaveURL(/\/me$/);
  await expectFound(page, 1);
});

test("구글 로그인이 아직 꺼져 있으면 버튼을 막고 알려준다", async ({ page }) => {
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: { google: false } } }));
  await page.goto("/me");
  await expect(page.getByText("구글 로그인은 아직 준비 중이에요", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "구글로 로그인" })).toBeDisabled();
});

test("탈퇴는 한 번 더 확인하고, 기록과 사진을 실제로 지운다", async ({ page, context }) => {
  await googleAs(context, unique());
  await collect(page, context, ALONE);
  await login(page);
  await expect(page.getByTestId("account-google")).toBeVisible();
  const id = await userId(page);
  await page.getByRole("button", { name: "회원탈퇴" }).click();
  const box = page.getByTestId("delete-account");
  await expect(box).toContainText("내가 보낸 제보");
  await expect(box.getByRole("button", { name: "모두 지우기" })).toBeDisabled();
  await box.getByRole("checkbox").check();
  await box.getByRole("button", { name: "모두 지우기" }).click();
  await expect(page.getByText("모두 지웠어요")).toBeVisible();

  expect((await rowsOf(page, "collections")).filter((r: { user_id: string }) => r.user_id === id)).toEqual([]);
  const files: string[] = await (await page.request.get(`${FAKE}/__files`)).json();
  expect(files.filter((f) => f.startsWith(id))).toEqual([]);
  await expectFound(page, 0);
});

test("위치에 동의하지 않으면 등록이 막히고, 내 정보에서 동의·취소할 수 있다. 갤러리 업로드는 없다", async ({ page, context }) => {
  await context.setGeolocation(ALONE);
  await page.goto("/capture");
  await expect(page.locator('input[type="file"]')).toHaveCount(0);

  await page.goto("/me");
  const card = page.getByTestId("location-status");
  await card.getByRole("button", { name: "동의 취소하기" }).click();
  await expect(card).toContainText("동의하지 않았어요");
  await card.getByRole("button", { name: "위치 사용에 동의하기" }).click();
  await expect(card).toContainText("위치 사용: 동의했어요");
  await card.getByRole("button", { name: "동의 취소하기" }).click();

  // 화면만 이동해요 (새로고침하면 시험 준비 코드가 다시 동의해요)
  await page.getByRole("link", { name: /지도/ }).click();
  await page.getByRole("link", { name: "돌하르방 찍기" }).click();
  await expect(page.getByTestId("location-consent")).toBeVisible();
  await expect(page.getByRole("button", { name: "사진 찍기" })).toHaveCount(0);
});

test("업적: 하나를 찾으면 첫 배지와 최근 기록이 생긴다", async ({ page, context }) => {
  await page.goto("/badges");
  await expect(page.getByTestId("badge-first")).toHaveAttribute("data-earned", "false");
  await collect(page, context, ALONE);
  await page.goto("/badges");
  await expect(page.getByTestId("badge-first")).toHaveAttribute("data-earned", "true");
  await expect(page.getByTestId("badge-region-예시 B")).toHaveAttribute("data-earned", "true");
  await expect(page.getByTestId("badge-all")).toContainText("1/3");
  await expect(page.getByTestId("recent")).toContainText("EX-003");
});
