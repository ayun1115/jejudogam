# START HERE — 처음 받았을 때 따라 하기

이 폴더를 통째로 받은 사람이 **자기 GitHub에 올려서 이어서 작업**할 수 있게 쓴 안내서예요.
코딩을 몰라도 위에서부터 순서대로 하면 돼요.

---

## 0. 준비물

- 컴퓨터에 [Node.js](https://nodejs.org) (LTS 버전) 설치
- 컴퓨터에 [Git](https://git-scm.com) 설치
- 계정: GitHub, Vercel, Supabase, (로그인용, 선택) 구글 클라우드
  - 가입·약관 동의·키 발급은 **직접** 하셔야 해요.

## 1. 폴더 정리

받은 폴더 안에 아래가 있으면 **지우고** 시작하세요(자동으로 다시 만들어져요).

- `node_modules` 폴더, `.next` 폴더
- `.env.local` 파일 — 이건 전 주인의 비밀 키예요. 받았다면 꼭 지우고, 전 주인에게 키를 새로 바꾸라고 알려주세요.

## 2. 내 컴퓨터에서 켜보기

PowerShell을 열고 이 폴더로 이동한 뒤:

```powershell
npm install
```

```powershell
Copy-Item .env.example .env.local
```

```powershell
npm run dev
```

http://localhost:3000 이 열리면 성공이에요. (키를 아직 안 넣어서 도감은 비어 있어요.)

## 3. GitHub에 올리기

1. GitHub 웹사이트에서 **빈 저장소**를 만들어요(README 추가 체크 해제).
2. 이 폴더에서:

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git commit -m "처음 올리기"
```

```powershell
git remote add origin https://github.com/<내아이디>/<저장소이름>.git
```

```powershell
git push -u origin main
```

> 처음 push할 때 GitHub 로그인 창이 뜨면 직접 로그인하세요.
> 브랜치는 `main` 하나만 쓰고, `--force` 옵션은 쓰지 마세요.

## 4. Supabase (데이터베이스) 설정

[docs/supabase.md](docs/supabase.md)를 순서대로 따라 하세요. 요약:

1. Supabase에서 새 프로젝트 만들기
2. SQL Editor에 `supabase/schema.sql` 전체 붙여넣고 실행
3. 익명 로그인 켜기
4. 프로젝트 주소와 키를 `.env.local`에 넣기
5. 돌하르방 데이터 넣기(CSV)

## 5. Vercel (배포) 설정

1. Vercel에서 **Add New → Project** → GitHub 저장소 선택 → Import
2. **Environment Variables**에 `.env.example`에 있는 이름들과 값을 넣기
3. **Deploy** → 몇 분 뒤 `https://<이름>.vercel.app` 주소가 생겨요
4. 이후로는 `main`에 push할 때마다 자동으로 다시 배포돼요

## 6. 구글 로그인 켜기

[docs/google-login.md](docs/google-login.md) 순서대로 하면 돼요. 하지 않아도 앱은 로그인 없이 동작해요.

## 7. 어디에 뭐가 있나요?

| 위치 | 내용 |
|---|---|
| `PLAN.md` | 기획서(무엇을 왜 이렇게 만드는지) |
| `src/app/` | 화면들 (도감 `/`, 지도 `/map`, 업적 `/badges`, 내 정보 `/me`, 제보 `/report`) |
| `src/components/` | 여러 화면에서 같이 쓰는 조각 |
| `src/lib/constants.ts` | 규칙 숫자(수집 거리 50m 등) — 여기만 고치면 돼요 |
| `src/lib/geo.ts` | 거리 계산 |
| `src/lib/server/` | 서버에서만 쓰는 코드("?" 원 계산 등) |
| `supabase/schema.sql` | 데이터베이스 만드는 SQL |
| `data/` | 돌하르방 입력 양식(CSV)과 [예시] 데이터 |
| `tests/` | 자동 테스트 |

## 8. 지키는 약속

- 비밀 키는 `.env.local`과 Vercel 설정에만. 코드·커밋·채팅에 쓰지 않기
- 돌하르방 좌표는 직접 확인한 것만 넣기(추측 금지)
- 위치는 동의 후에만, 도감 채울 때 좌표는 저장하지 않기
