# 구글 로그인 켜기

앱에는 구글 로그인이 이미 들어 있어요. 아래 설정을 마치면 "내 정보"의 **구글로 로그인** 버튼이 저절로 켜져요. (다시 배포하지 않아도 돼요)

> 화면의 메뉴 이름은 조금씩 바뀔 수 있어요. 비슷한 이름을 찾아주세요.
> 클라이언트 보안 비밀번호(Client Secret)는 **채팅이나 코드에 쓰지 말고** Supabase 화면에만 붙여넣으세요.

## 1. Supabase에서 돌아올 주소 복사하기

1. Supabase → 우리 프로젝트 → **Authentication → Sign In / Providers → Google** 을 열어요.
2. **Callback URL** 을 복사해요. `https://(프로젝트).supabase.co/auth/v1/callback` 모양이에요.
3. 이 창은 닫지 말고 두세요.

## 2. 구글에서 로그인 열쇠 만들기

1. https://console.cloud.google.com/auth/overview 를 열고 새 프로젝트를 만들어요(이름 예: `jejudogam`).
2. 처음이면 앱 정보를 물어봐요. 앱 이름은 `제주도감`, 대상(Audience)은 **외부(External)** 로 골라요.
3. **클라이언트(Clients) → 클라이언트 만들기** → 종류는 **웹 애플리케이션**.
4. **승인된 자바스크립트 원본**에 두 개를 넣어요.
   - `https://jejudogam.vercel.app`
   - `http://localhost:3000`
5. **승인된 리디렉션 URI**에 1번에서 복사한 주소를 넣고 만들어요.
6. **클라이언트 ID**와 **클라이언트 보안 비밀번호**가 나와요.
7. **대상(Audience)** 화면에서 **앱 게시(Publish app)** 를 눌러요. "테스트" 상태로 두면 직접 등록한 사람만 로그인할 수 있어요.

## 3. Supabase에 붙여넣기

1. 1번 창에서 **Enable** 을 켜고, 클라이언트 ID와 보안 비밀번호를 붙여넣고 저장해요.
2. **Authentication → Sign In / Providers** 에서 **Allow manual linking** 을 켜요. 로그인 없이 모은 도감을 구글 계정에 묶는 데 꼭 필요해요.
3. **Authentication → URL Configuration**
   - **Site URL**: `https://jejudogam.vercel.app`
   - **Redirect URLs**: `https://jejudogam.vercel.app/me` 와 `http://localhost:3000/me`

## 4. 확인하기

1. 휴대폰 크롬이나 사파리로 사이트 → 내 정보 → **구글로 로그인**
2. "구글로 로그인했어요"가 나오면 끝이에요.

| 이런 화면이 나오면 | 확인할 것 |
|---|---|
| 버튼이 흐리고 "준비 중" | 3-1의 Enable 을 켰는지 |
| `redirect_uri_mismatch` | 2-5의 주소가 Callback URL과 똑같은지 |
| "로그인을 열지 못했어요" | 3-2의 Allow manual linking |
| 로그인 뒤 다른 화면으로 감 | 3-3의 Redirect URLs |
| 카카오톡 안에서 안 됨 | 구글이 막은 거예요. 크롬이나 사파리로 열어주세요 |

## 어떻게 동작하나요?

- 처음에는 로그인 없이 써요. 로그인하면 지금 도감이 그대로 구글 계정에 묶여요.
- 그 구글 계정에 이미 다른 도감이 있으면 합칠지 물어봐요. 같은 돌하르방은 먼저 채운 기록을 남겨요.
- 로그아웃하면 빈 도감으로 시작하고, 예전 도감은 계정에 남아요.
- 탈퇴하면 기록, 별명, 사진, 닉네임, 계정을 실제로 지워요. 제보는 처음부터 보낸 사람을 적지 않아서 내용만 남아요.
