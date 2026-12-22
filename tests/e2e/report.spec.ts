import { expect, test, type Page } from "@playwright/test";

// 제보하기: 가짜 서버에만 저장돼요
const FAKE = "http://127.0.0.1:54329";
const rowsOf = async (page: Page, table: string) => (await page.request.get(`${FAKE}/__rows/${table}`)).json();

async function fillNew(page: Page, name: string) {
  await page.goto("/report");
  await page.getByLabel("이름").fill(name);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "돌하르방 앞에서 위치 담기" }).click();
  await expect(page.getByText(/위치를 담았어요/)).toBeVisible();
}
const send = (page: Page) => page.getByRole("button", { name: "제보 보내기" }).click();

test("동의와 위치 없이는 못 보내고, 보내면 좌표를 줄여서 이름 없이 저장한다", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 33.4123456, longitude: 126.5123456, accuracy: 10 });
  const name = `[예시] 제보 ${Date.now()}`;
  await page.goto("/report");
  await send(page);
  await expect(page.getByText("돌하르방 이름이나", { exact: false })).toBeVisible();
  await expect(page.getByText("위치 저장에 동의해야", { exact: false })).toBeVisible();

  await fillNew(page, name);
  await send(page);
  await expect(page.getByTestId("report-done")).toContainText("오늘은 2번 더");
  const report = (await rowsOf(page, "reports")).find((r: { name: string }) => r.name === name);
  expect(report).toMatchObject({ kind: "new", status: "pending" });
  const id = await page.evaluate(() => JSON.parse(localStorage.getItem("jejudogam.auth")!).user.id as string);
  expect(JSON.stringify(report)).not.toContain(id);
  const place = (await rowsOf(page, "report_locations")).find((r: { report_id: string }) => r.report_id === report.id);
  expect(place).toMatchObject({ lat: 33.4123, lng: 126.5123 });
});

test("가까이에 이미 있으면 물어보고, 하루 3번이 넘으면 막는다", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 33.35, longitude: 126.7, accuracy: 10 });
  for (let i = 0; i < 3; i++) {
    await fillNew(page, `[예시] 같은 곳 ${i}`);
    await send(page);
    if (i > 0) {
      await expect(page.getByTestId("report-duplicate")).toBeVisible();
      await page.getByRole("button", { name: "그래도 보내기" }).click();
    }
    await expect(page.getByTestId("report-done")).toBeVisible();
  }
  await fillNew(page, "[예시] 네 번째");
  await send(page);
  await expect(page.getByText("제보는 하루에 3번까지", { exact: false })).toBeVisible();
});

test("위치가 다른 돌하르방은 골라서 보내고, 제주도 밖에서는 막는다", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 37.5, longitude: 127, accuracy: 10 });
  await page.goto("/report");
  await page.getByRole("button", { name: "위치가 달라요" }).click();
  await expect(page.locator("option").nth(1)).toHaveText(/\?\?\?/); // 못 찾은 이름은 숨겨요
  await page.getByLabel("어느 돌하르방인가요?").selectOption("EX-002");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "돌하르방 앞에서 위치 담기" }).click();
  await expect(page.getByText("제주도 안에서만 제보할 수 있어요.")).toBeVisible();
  await context.setGeolocation({ latitude: 33.4, longitude: 126.9, accuracy: 10 });
  await page.getByRole("button", { name: "돌하르방 앞에서 위치 담기" }).click();
  await expect(page.getByText(/위치를 담았어요/)).toBeVisible();
  await send(page);
  await expect(page.getByTestId("report-done")).toBeVisible();
});
