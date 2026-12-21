# 제주도감 — 제주도 감? 제주 또 감!

제주의 돌하르방을 직접 찾아가 사진을 찍으면, 그 사진으로 도감 칸이 채워지는 모바일 웹앱이에요.

- 처음엔 모든 칸이 실루엣과 "???"예요.
- 지도에는 돌하르방 근처에 "?" 구역(반경 50~100m 원)이 보여요. 정확한 위치는 일부러 숨겨요.
- 구역 안에서 사진을 찍어 올리면, 휴대폰 위치가 50m 안일 때 칸이 내 사진으로 채워져요.
- 도감에 없는 돌하르방은 제보할 수 있고, 관리자가 승인하면 반영돼요.

> 처음 받으셨나요? **[START_HERE.md](START_HERE.md)** 부터 읽어주세요.
> 설계는 [PLAN.md](PLAN.md), 데이터베이스 설정은 [docs/supabase.md](docs/supabase.md)에 있어요.

---

## 기술

Next.js(App Router) · TypeScript · Tailwind CSS · Supabase(데이터베이스·로그인·사진 보관) · 카카오맵 · Vercel(배포)

## 내 컴퓨터에서 실행하기

필요한 것: [Node.js](https://nodejs.org) 20 이상

```powershell
npm install
```

```powershell
Copy-Item .env.example .env.local
```

`.env.local`을 열어 값을 채운 뒤:

```powershell
npm run dev
```

브라우저에서 http://localhost:3000 을 열어요. 휴대폰 화면으로 보려면 브라우저 개발자 도구에서 390px 너비로 맞춰요.

## 테스트

```powershell
npm test
```

거리 계산, 근접 판정, "?" 원 계산, 제보 중복 감지, 닉네임 검사를 확인해요.

```powershell
npx playwright install chromium
```

```powershell
npm run test:e2e
```

화면이 제대로 뜨는지 확인해요(첫 줄은 처음 한 번만, 시험용 브라우저를 내려받아요).

## 환경변수 이름

값은 `.env.local`(내 컴퓨터)과 Vercel 설정에만 넣고, 코드·커밋·채팅에는 절대 쓰지 않아요.

| 이름 | 어디서 씀 | 설명 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 브라우저·서버 | Supabase 프로젝트 주소 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 브라우저·서버 | Supabase 공개용 키(anon 또는 publishable) |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 브라우저 | 카카오맵 JavaScript 키(등록한 주소에서만 작동) |
| `SUPABASE_SERVICE_ROLE_KEY` | **서버 전용** | Supabase 비밀 키. 브라우저에 절대 노출 금지 |
| `HINT_SALT` | **서버 전용** | "?" 원 위치를 정하는 비밀 값(아무 긴 문장) |
| `GEMINI_API_KEY` | **서버 전용** | (선택) AI 사진 확인. 없으면 건너뜀 |
| `DEMO_MODE_ALLOWED` | 서버 | `false`면 데모 모드 스위치 숨김 |

> `NEXT_PUBLIC_`으로 시작하는 값과 `DEMO_MODE_ALLOWED`는 빌드할 때 들어가요. Vercel에서 바꾸면 **다시 배포**해야 반영돼요.

## 배포 (Vercel)

1. GitHub 저장소 `ayun1115/jejudogam`의 `main` 브랜치에 올리면 Vercel이 자동으로 배포해요.
2. Vercel 프로젝트 → Settings → Environment Variables 에 위 표의 이름과 값을 넣어요.
3. 자세한 순서는 [START_HERE.md](START_HERE.md)를 참고하세요.

## 데이터 출처

- **직접 수집**: 프로젝트 운영자가 현장에서 직접 확인해 입력한 돌하르방 위치·정보
- **사용자 제보**: 사용자가 보낸 제보 중 운영자가 확인·승인한 것
- 테스트용 가짜 데이터(`data/sample_dolharubang.csv`)는 이름에 **[예시]**가 붙어 있고, 좌표는 바다 위예요.
- 지도: 카카오맵 (이용 조건·출처 표기는 연결 단계에서 공식 문서를 확인해 반영 예정)

## 개인정보·위치 정보

- 위치는 동의한 뒤에만 써요.
- 도감을 채울 때 내 좌표는 거리 계산에만 쓰고 저장하지 않아요.
- 예외: 새 돌하르방 제보 시, 따로 동의하면 그 돌하르방 좌표만 소수점 4자리로 저장해요. 제보자 정보와 좌표는 분리 저장해요.
- 사진은 기본적으로 나만 볼 수 있어요.
