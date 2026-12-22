import { expect, test } from "@playwright/test";

// 처음 들어온 사람: 아무것도 저장되지 않은 상태
test.use({ storageState: { cookies: [], origins: [] } });

test("처음 안내를 넘겨 보고 위치는 나중에 해도 도감을 볼 수 있다", async ({ page }) => {
  await page.goto("/");
  const guide = page.getByRole("dialog", { name: "처음 안내" });
  await expect(guide.getByRole("heading", { name: "제주도감" })).toBeVisible();
  await guide.getByRole("button", { name: "다음" }).click();
  await expect(guide.getByRole("heading", { name: "이렇게 모아요" })).toBeVisible();
  await guide.getByRole("button", { name: "다음" }).click();
  await expect(guide.getByTestId("location-consent")).toBeVisible();
  await guide.getByRole("button", { name: "나중에 할게요" }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("jejudogam.locationConsent"))).toBeNull();

  // 두 번째부터는 안 나오고, 내 정보에서 다시 볼 수 있어요
  await page.reload();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect(guide).toHaveCount(0);
  await page.goto("/me");
  await page.getByRole("link", { name: "처음 안내 다시 보기" }).click();
  await expect(guide).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(guide).toHaveCount(0);
});

test("안내에서 위치에 동의하면 바로 시작하고, 동의가 저장된다", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 33.4, longitude: 126.5, accuracy: 10 });
  await page.goto("/");
  const guide = page.getByRole("dialog", { name: "처음 안내" });
  await guide.getByRole("button", { name: "다음" }).click();
  await guide.getByRole("button", { name: "다음" }).click();
  await guide.getByRole("button", { name: "동의하고 위치 켜기" }).click();
  await expect(guide).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("jejudogam.locationConsent"))).toBe("yes");
});

test("위치가 꺼져 있어도 안내를 마칠 수 있고, 다른 화면에서는 안내가 가로막지 않는다", async ({ page, context }) => {
  await context.clearPermissions();
  await page.addInitScript(() => {
    navigator.permissions.query = async () => ({ state: "denied" }) as PermissionStatus;
  });
  await page.goto("/privacy");
  const guide = page.getByRole("dialog", { name: "처음 안내" });
  await expect(page.getByRole("heading", { name: "개인정보와 위치 정보 안내" })).toBeVisible();
  await expect(guide).toHaveCount(0);
  await page.goto("/");
  await guide.getByRole("button", { name: "다음" }).click();
  await guide.getByRole("button", { name: "다음" }).click();
  await expect(guide.getByTestId("location-denied")).toBeVisible();
  await guide.getByRole("button", { name: "도감 보러 가기" }).click();
  await expect(guide).toHaveCount(0);
});

test("제주 밖에서도 세 번만 누르면 데모 모드로 지도에서 시작한다", async ({ page }) => {
  await page.goto("/");
  const guide = page.getByRole("dialog", { name: "처음 안내" });
  await guide.getByRole("button", { name: "다음" }).click();
  await expect(guide.getByTestId("sample-card")).toContainText("예시");
  await guide.getByRole("button", { name: "다음" }).click();
  await guide.getByRole("button", { name: "데모 모드로 체험하기" }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await expect(page).toHaveURL(/\/map$/);
  await expect(page.getByTestId("demo-badge")).toBeVisible();
  // 위치를 묻지 않고 바로 찍을 수 있어요
  await expect(page.getByRole("button", { name: "위치 켜기" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "돌하르방 찍기" })).toBeVisible();
});
