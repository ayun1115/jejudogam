import { expect, test } from "@playwright/test";

test("탭 4개로 이동할 수 있다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "돌하르방 도감" })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "주요 메뉴" });
  await nav.getByRole("link", { name: /지도/ }).click();
  await expect(page.getByRole("heading", { name: "지도" })).toBeVisible();
  await nav.getByRole("link", { name: /제보/ }).click();
  await expect(page.getByRole("heading", { name: "제보하기" })).toBeVisible();
  await nav.getByRole("link", { name: /내 정보/ }).click();
  await expect(page.getByRole("heading", { name: "내 정보" })).toBeVisible();
});

test("모든 탭 버튼은 44px 이상", async ({ page }) => {
  await page.goto("/");
  const links = page.getByRole("navigation", { name: "주요 메뉴" }).getByRole("link");
  for (const link of await links.all()) {
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
});

test("데모 모드를 켜면 큰 '데모' 띠가 보인다", async ({ page }) => {
  await page.goto("/me");
  await expect(page.getByTestId("demo-banner")).toHaveCount(0);
  await page.getByRole("switch", { name: "데모 위치 모드" }).click();
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await page.goto("/");
  await expect(page.getByTestId("demo-banner")).toBeVisible();
});

test("모든 화면에 데이터 출처가 있다", async ({ page }) => {
  for (const path of ["/", "/map", "/report", "/me"]) {
    await page.goto(path);
    await expect(page.getByText(/데이터 출처: 직접 수집/)).toBeVisible();
  }
});
