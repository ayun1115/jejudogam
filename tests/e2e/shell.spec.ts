import { expect, test } from "@playwright/test";

test("탭 4개로 이동할 수 있다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "제주도감" })).toBeVisible();
  // 로고 하르방이 제목 왼쪽에 있어요
  const logo = (await page.getByTestId("logo-harubang").boundingBox())!;
  const title = (await page.getByRole("heading", { name: "제주도감" }).boundingBox())!;
  expect(logo.x + logo.width).toBeLessThan(title.x);

  const nav = page.getByRole("navigation", { name: "주요 메뉴" });
  await nav.getByRole("link", { name: /지도/ }).click();
  await expect(page.getByRole("heading", { name: "지도" })).toBeVisible();
  await nav.getByRole("link", { name: /업적/ }).click();
  await expect(page.getByRole("heading", { name: "업적" })).toBeVisible();
  await nav.getByRole("link", { name: /내 정보/ }).click();
  await expect(page.getByRole("heading", { name: "내 정보" })).toBeVisible();
  await expect(nav.getByRole("link")).toHaveText(["도감", "지도", "업적", "내 정보"]);

  // 제보는 내 정보 안에 있고, 그때도 내 정보 탭이 켜져 있어요
  await page.getByRole("link", { name: "미발견 돌하르방 제보하기" }).click();
  await expect(page.getByRole("heading", { name: "제보하기" })).toBeVisible();
  await expect(nav.getByRole("link", { name: /내 정보/ })).toHaveAttribute("aria-current", "page");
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
  // 띠에서 바로 끌 수 있어요
  await page.getByRole("button", { name: "데모 모드 끄기" }).click();
  await expect(page.getByTestId("demo-banner")).toHaveCount(0);
});

test("모든 화면에 데이터 출처가 있다", async ({ page }) => {
  for (const path of ["/", "/map", "/badges", "/me", "/report", "/privacy"]) {
    await page.goto(path);
    await expect(page.getByText(/데이터 출처: 직접 수집/)).toBeVisible();
  }
});
