import { defineConfig, devices } from "@playwright/test";

// 화면 테스트 설정: 휴대폰(390px) 크기로 앱을 띄워서 확인해요.
export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL: "http://localhost:3000",
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
  },
  projects: [{ name: "mobile-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } } }],
  webServer: {
    command: "npm run build && npm run start",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
