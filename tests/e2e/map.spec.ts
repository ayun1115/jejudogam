import { expect, test, type Page } from "@playwright/test";

// 바깥 지도 서버에 기대지 않도록, 시험에서는 바탕색만 있는 지도를 써요. [예시] 좌표는 바다 위예요.
const STYLE = "https://tiles.openfreemap.org/**";
const blankMap = (page: Page) =>
  page.route(STYLE, (r) =>
    r.fulfill({
      json: {
        version: 8,
        sources: { openmaptiles: { type: "vector", tiles: [], maxzoom: 14 } },
        layers: [{ id: "background", type: "background", paint: { "background-color": "#fff" } }],
      },
    }),
  );
const HERE = { latitude: 33.045, longitude: 126.4, accuracy: 10 };

test("동의 없이도 지도와 목록을 보고, 정확한 위치와 이름은 오지 않는다", async ({ page }) => {
  await blankMap(page);
  const api = page.waitForResponse("**/api/map");
  await page.goto("/map");
  const text = await (await api).text();
  expect(text).not.toContain("통칭");
  expect(text).not.toContain('"lat":33.05,');
  await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible();
  // 지도가 실제로 자리를 차지하는지 (높이가 0이면 아무것도 안 보여요)
  expect((await page.getByTestId("map").boundingBox())!.height).toBeGreaterThan(300);
  await expect(page.getByText("지도를 펼치는 중이에요")).toHaveCount(0);
  // 처음에는 거리에서 보는 3D라 하나씩 서 있고, 멀리서 보면 붙어 있는 두 곳이 숫자로 묶여요
  const pins = page.getByRole("button", { name: /아직 못 찾은 곳/ });
  await expect(pins).toHaveCount(3);
  await page.getByRole("button", { name: "제주 전체 보기" }).click();
  await expect(pins).toHaveCount(1);
  await page.getByRole("button", { name: /돌하르방 2곳 묶음/ }).click();
  await expect(pins).toHaveCount(3);
  await expect(page.getByRole("button", { name: "위치 켜기" })).toBeVisible();
  await expect(page.getByTestId("me-marker")).toHaveCount(0);

  await page.getByRole("link", { name: /No\. 003/ }).click();
  await expect(page.getByTestId("map-selected")).toContainText("No. 003");
  // 카메라는 돌하르방을 고르지 않아도 되는 버튼 하나뿐이고, 정보 카드에 가리지 않아요
  await page.getByRole("link", { name: "돌하르방 찍기" }).click();
  await expect(page).toHaveURL(/\/capture$/);
});

test("위치를 켜면 나를 따라가고 가까운 순서로 바뀐다", async ({ page, context }) => {
  await blankMap(page);
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(HERE);
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) posts.push(`${r.method()} ${r.url()} ${r.postData() ?? ""}`);
  });
  await page.goto("/map");
  await page.getByRole("button", { name: "위치 켜기" }).click();
  await page.getByRole("button", { name: "동의하고 위치 켜기" }).click();
  await expect(page.getByTestId("me-marker")).toBeVisible();
  await expect(page.getByRole("heading", { name: "가까운 순서" })).toBeVisible();

  const list = page.getByRole("list").filter({ hasText: "No. 003" }).getByRole("listitem");
  const first = await list.first().innerText();
  expect(first).toMatch(/\d+m/);
  await expect(list.last()).toContainText("No. 003");

  // 걸어가면 거리가 바뀌어요
  await context.setGeolocation({ ...HERE, latitude: 33.047 });
  await expect(list.first()).not.toHaveText(first);
  // 내 위치는 서버로 가지 않아요
  expect(posts.join("\n")).not.toMatch(/33\.04|126\.4/);
});

test("보는 방향으로 지도가 돈다", async ({ page, context }) => {
  await blankMap(page);
  await context.grantPermissions(["geolocation", "accelerometer", "gyroscope", "magnetometer"]);
  await context.setGeolocation({ ...HERE, latitude: 33.0482 });
  await page.addInitScript(() => localStorage.setItem("jejudogam.locationConsent", "yes"));
  await page.goto("/map");
  const pin = page.getByRole("button", { name: /^001번/ });
  await expect(page.getByTestId("me-marker")).toBeVisible();
  // 내 쪽으로 날아가는 움직임이 끝날 때까지 기다려요
  const place = async () => JSON.stringify(await pin.boundingBox());
  let last = "";
  await expect.poll(async () => { const now = await place(); const same = now === last; last = now; return same; }, { intervals: [400] }).toBe(true);
  const me = (await page.getByTestId("me-marker").boundingBox())!;
  // 북쪽에 있는 001번은 처음에 내 위쪽에 있어요
  expect((await pin.boundingBox())!.y).toBeLessThan(me.y);

  // 남쪽(180도)을 보면 001번이 내 뒤, 즉 화면 아래로 가요
  await page.getByRole("button", { name: "보는 방향으로 지도 돌리기" }).click();
  await expect
    .poll(async () => {
      await page.evaluate(() =>
        window.dispatchEvent(Object.assign(new Event("deviceorientationabsolute"), { alpha: 180, absolute: true })),
      );
      return (await pin.boundingBox())!.y;
    })
    .toBeGreaterThan(me.y + 50);

  // 다시 북쪽을 보고, 서 있는 입체 하르방을 직접 눌러요
  await expect
    .poll(async () => {
      await page.evaluate(() =>
        window.dispatchEvent(Object.assign(new Event("deviceorientationabsolute"), { alpha: 0, absolute: true })),
      );
      return (await pin.boundingBox())!.y;
    })
    .toBeLessThan(me.y);
  await pin.click();
  await expect(page.getByTestId("map-selected")).toContainText("No. 001");
});

test("컴퓨터처럼 위치가 대략적이면 오차를 알려준다", async ({ page, context }) => {
  await blankMap(page);
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ ...HERE, accuracy: 1500 });
  await page.goto("/map");
  await page.getByRole("button", { name: "위치 켜기" }).click();
  await page.getByRole("button", { name: "동의하고 위치 켜기" }).click();
  await expect(page.getByText("대략적인 위치예요 (오차 약 1.5km)")).toBeVisible();
});

test("위치를 받지 못하면 이유를 알려준다", async ({ page }) => {
  await blankMap(page);
  // 위치 서비스가 꺼진 컴퓨터 흉내 (권한은 있지만 위치를 못 줌)
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) => fail?.({ code: 2 } as GeolocationPositionError);
  });
  await page.context().grantPermissions(["geolocation"]);
  await page.goto("/map");
  await page.getByRole("button", { name: "위치 켜기" }).click();
  await page.getByRole("button", { name: "동의하고 위치 켜기" }).click();
  await expect(page.getByText("위치를 받지 못했어요")).toBeVisible();
});

test("지도가 안 뜨면 목록으로 볼 수 있다", async ({ page }) => {
  await page.route(STYLE, (r) => r.abort());
  await page.goto("/map");
  await expect(page.getByText("지도를 불러오지 못했어요")).toBeVisible();
  await page.getByRole("link", { name: /No\. 001/ }).click();
  await expect(page).toHaveURL(/card\?id=EX-001/);
});

test("지도가 느리면 기다리는 동안 이야기가 나온다", async ({ page }) => {
  await page.route(STYLE, () => {});
  await page.goto("/map");
  await expect(page.getByTestId("loading-story")).toBeVisible();
});

test("제주도 밖에 있으면 지도는 제주에 머물고 이유를 알려준다", async ({ page, context }) => {
  await blankMap(page);
  await context.grantPermissions(["geolocation"]);
  // 서울시청 근처 (제주 밖이면 어디든 같아요)
  await context.setGeolocation({ latitude: 37.566, longitude: 126.978, accuracy: 20 });
  await page.addInitScript(() => localStorage.setItem("jejudogam.locationConsent", "yes"));
  await page.goto("/map");
  await expect(page.getByText("지금은 제주도 밖에 있어요")).toBeVisible();
  await expect(page.getByTestId("me-marker")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /아직 못 찾은 곳/ })).toHaveCount(3);
});
