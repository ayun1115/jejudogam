import { expect, type BrowserContext, type Page } from "@playwright/test";

// [예시] 가짜 서버: EX-001 과 EX-002 는 같은 자리, EX-003 은 멀리 떨어져 혼자 있어요 (모두 바다 위)
export const TWINS = { latitude: 33.05, longitude: 126.4, accuracy: 10 };
export const ALONE = { latitude: 33.2, longitude: 126.4, accuracy: 10 };

/** 가짜 지도 바탕, 위치·카메라 권한, 위치 동의까지 끝낸 상태 */
export async function readyToCapture(page: Page, context: BrowserContext) {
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
}

/** 지도의 카메라 버튼 → 카메라가 저절로 열림 → 찍기 → 보내기 */
export async function shootFromMap(page: Page) {
  await page.getByRole("link", { name: "돌하르방 찍기" }).click();
  // 브라우저를 켠 뒤 첫 카메라는 컴퓨터가 바쁘면 5초를 넘길 때가 있어서 넉넉히 기다려요
  await expect(page.getByText(/위치 정확도/)).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => [...document.querySelectorAll("video")].some((v) => v.videoWidth > 0));
  await page.getByRole("button", { name: "사진 찍기" }).click();
  await expect(page.getByTestId("ai-notice")).toContainText("구글 AI(Gemini)로 보내"); // 보내기 전에 알려요
  const answer = page.waitForResponse("**/api/capture/submit");
  await page.getByRole("button", { name: "이 사진으로 등록" }).click();
  return (await answer).text();
}
