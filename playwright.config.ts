import { defineConfig, devices } from "@playwright/test";

// 화면 테스트 설정: 휴대폰(390px) 크기로 앱을 띄워서 확인해요.
// 진짜 Supabase 대신 내 컴퓨터 안의 가짜 서버(tests/e2e/fake-supabase.mjs)를 써요.
// 브라우저는 컴퓨터에 이미 있는 Edge를 써요. (크롬으로 하려면 PW_CHANNEL=chrome)
const APP = "http://localhost:3100";
const FAKE = "http://127.0.0.1:54329";

export default defineConfig({
  testDir: "tests/e2e",
  // 처음 안내는 이미 본 상태로 시작해요 (안내 자체는 welcome.spec.ts 에서 따로 확인)
  use: {
    storageState: { cookies: [], origins: [{ origin: APP, localStorage: [{ name: "jejudogam.welcomeSeen", value: "yes" }] }] },
    baseURL: APP, locale: "ko-KR", screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        channel: process.env.PW_CHANNEL ?? "msedge",
        viewport: { width: 390, height: 844 },
        launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
      },
    },
  ],
  webServer: [
    { command: "node tests/e2e/fake-supabase.mjs", url: `${FAKE}/health`, reuseExistingServer: false },
    {
      command: "npm run build && npx next start -p 3100",
      url: APP,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        NEXT_DIST_DIR: ".next-e2e", // 평소 빌드(.next)와 섞이지 않게
        NEXT_PUBLIC_SUPABASE_URL: FAKE,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "fake-anon",
        SUPABASE_SERVICE_ROLE_KEY: "fake-service",
        HINT_SALT: "e2e-only",
        DEMO_MODE_ALLOWED: "true",
        // 진짜 Gemini 대신 가짜 서버가 대답해요
        GEMINI_API_KEY: "fake-gemini",
        GEMINI_API_URL: FAKE,
      },
    },
  ],
});
