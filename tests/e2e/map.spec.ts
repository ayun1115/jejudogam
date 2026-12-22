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

/** [예시] 찾은 곳 2개(붙어 있음)와 못 찾은 곳 1개 */
const found = (n: number, lng: number) => ({ id: `EX-00${n}`, no: `00${n}`, region: "예시", found: true, center: { lat: 33.05, lng }, name: `[예시] ${n}`, photoUrl: null });
const mockMap = (page: Page) =>
  page.route("**/api/map", (r) =>
    r.fulfill({
      json: {
        ok: true,
        targets: [
          found(1, 126.4),
          found(2, 126.4006),
          { id: "EX-003", no: "003", region: "예시", found: false, center: { lat: 33.2, lng: 126.4 }, radiusM: 2000, hints: { feature: "[예시] 특징" } },
        ],
      },
    }),
  );

test("못 찾은 곳은 지도에 표시하지 않고, 특징을 먼저 보여준 뒤 눌러야 넓은 구역이 나온다", async ({ page }) => {
  await blankMap(page);
  await mockMap(page);
  await page.goto("/map?id=EX-003");
  const panel = page.getByTestId("map-selected");
  await expect(panel.getByTestId("feature-hint")).toContainText("[예시] 특징");
  await expect(page.getByRole("button", { name: /못 찾은 곳/ })).toHaveCount(0);
  await panel.getByRole("button", { name: "어렵다면, 대략적인 구역 보기" }).click();
  await expect(panel).toContainText("넓은 동그라미 안 어딘가");
  await page.waitForTimeout(1800); // 구역으로 날아가는 시간
  await page.screenshot({ path: "test-results/map-area.png" });
});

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
  // 못 찾은 곳은 지도 위에 표시하지 않아요
  await expect(page.getByRole("button", { name: /못 찾은 곳|묶음/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "위치 켜기" })).toBeVisible();
  await expect(page.getByTestId("me-marker")).toHaveCount(0);

  await page.getByRole("link", { name: /No\. 003/ }).click();
  await expect(page.getByTestId("map-selected")).toContainText("No. 003");
  // 카메라는 돌하르방을 고르지 않아도 되는 버튼 하나뿐이고, 정보 카드에 가리지 않아요
  await page.getByRole("link", { name: "돌하르방 찍기" }).click();
  await expect(page).toHaveURL(/\/capture$/);
});

test("찾은 곳은 멀리서 보면 숫자로 묶이고, 누르면 펼쳐진다", async ({ page }) => {
  await blankMap(page);
  await mockMap(page);
  await page.goto("/map");
  await page.getByRole("button", { name: /돌하르방 2곳 묶음/ }).click();
  await expect(page.getByRole("button", { name: /, 찾은 곳$/ })).toHaveCount(2);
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
  expect(first).toMatch(/이 근처|약/);
  await expect(list.last()).toContainText("No. 003");

  // 걸어가면 거리가 바뀌어요
  await context.setGeolocation({ ...HERE, latitude: 33.1 });
  await expect(list.first()).not.toHaveText(first);
  // 내 위치는 서버로 가지 않아요
  expect(posts.join("\n")).not.toMatch(/33\.04|126\.4/);
});

test("보는 방향으로 지도가 돈다", async ({ page, context }) => {
  await blankMap(page);
  await mockMap(page);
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
});

test("지도에서 데모 모드를 켜고 끄면 표시와 내 정보에도 바로 반영된다", async ({ page }) => {
  await blankMap(page);
  await page.goto("/map");
  const toggle = page.getByRole("switch", { name: "데모 위치 모드" });
  const badge = page.getByTestId("demo-badge");
  await expect(toggle).toHaveText("데모 꺼짐");
  await expect(badge).toHaveCount(0);
  const [title, box] = [(await page.getByRole("heading", { name: "지도" }).boundingBox())!, (await toggle.boundingBox())!];
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(title.x + title.width).toBeLessThan(box.x);
  await toggle.click();
  await expect(toggle).toHaveText("데모 켜짐");
  await expect(badge).toBeVisible();
  await expect(page.getByTestId("me-marker")).toBeVisible();

  // 내 정보에서 끄면 지도에서도 꺼져 있어요
  const nav = page.getByRole("navigation", { name: "주요 메뉴" });
  await nav.getByRole("link", { name: /내 정보/ }).click();
  await expect(toggle).toBeChecked();
  await toggle.click();
  await nav.getByRole("link", { name: /지도/ }).click();
  await expect(toggle).toHaveText("데모 꺼짐");
  await expect(badge).toHaveCount(0);
});

test("지도가 안 떠도 데모 사용 중 표시가 보인다", async ({ page }) => {
  await page.route(STYLE, (r) => r.abort());
  await page.goto("/map");
  await page.getByRole("switch", { name: "데모 위치 모드" }).click();
  await expect(page.getByText("지도를 불러오지 못했어요")).toBeVisible();
  await expect(page.getByTestId("demo-badge")).toBeVisible();
});
