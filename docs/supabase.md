# Supabase 설정 안내

> Supabase 화면의 메뉴 이름은 업데이트로 조금씩 바뀔 수 있어요. 비슷한 이름을 찾아주세요.
> 키 값은 채팅이나 코드에 붙여넣지 말고 `.env.local`에만 넣으세요.

## 1. 프로젝트 만들기 (직접)

1. supabase.com 가입 → **New project**
2. 이름: `jejudogam`, 지역(Region): 한국과 가까운 곳(예: Seoul 또는 Tokyo)
3. 데이터베이스 비밀번호는 비밀번호 관리자에 저장해두세요(앱 코드에는 필요 없어요).

## 2. 테이블 만들기

1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. `supabase/schema.sql` 파일 내용을 전부 복사해서 붙여넣기 → **Run**
3. "Success" 가 나오면 끝. 왼쪽 **Table Editor**에 `dolharubang`, `profiles`, `collections`, `reports`, `report_locations`, `report_quota` 가 보여야 해요.

## 3. 익명 로그인 켜기

**Authentication → Sign In / Providers**(또는 Settings) 에서 **Anonymous sign-ins** 를 켜요.
사용자가 로그인 화면 없이 바로 쓸 수 있게 해주는 기능이에요.

## 4. 키를 `.env.local`에 넣기

**Project Settings → API**(또는 API Keys)에서:

| 화면에 보이는 것 | `.env.local` 이름 |
|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
| anon / publishable 키 | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| service_role / secret 키 | `SUPABASE_SERVICE_ROLE_KEY` ⚠️ 절대 공유 금지 |

`HINT_SALT`에는 아무도 모르는 긴 문장을 직접 지어서 넣어요(예: 좋아하는 문장 두세 개를 이어 붙이기).
한 번 정하면 바꾸지 마세요. 바꾸면 지도의 "?" 원 위치가 전부 달라져요.

## 5. 돌하르방 데이터 넣기 (CSV)

지금 데이터는 `data/top30.csv` 에 있어요(구글 시트 "TOP 30"). 한 줄에 돌하르방 하나예요.
새로 만들 때는 `data/dolharubang_template.csv` 를 엑셀이나 구글 시트로 열어 채우고 **CSV UTF-8** 형식으로 저장해요.

| 칸 | 예 | 설명 |
|---|---|---|
| `id` | `JJ-001` | 겹치지 않는 번호. 도감 순서가 돼요 |
| `name` | 슉슈슉르방 | 많이 불리는 이름 |
| `official_name` | | 정식 명칭(모르면 빈칸) |
| `region` | 북부 | 지역 필터에 쓰여요 |
| `lat`, `lng` | 33.xxxxxx, 126.xxxxxx | 위도, 경도 |
| `location_desc` | … | 위치 설명(수집 후 공개) |
| `origin` | | 유래·역사(확인된 것만, 모르면 빈칸) |
| `features`, `description` | … | 특징, 설명(수집 후 공개) |
| `pair_group` | | 짝끼리 같은 값 |
| `ref_photo_path` | | 기준 사진 파일 이름. 사진 이름이 `JJ-001.jpg`처럼 번호와 같으면 비워도 돼요 |
| `collected_on` | 2026-12-22 | **현장에서** 위치를 확인한 날(안 했으면 빈칸) |
| `source_detail` | … | 출처 |
| `memo_…` | … | 우리끼리 보는 메모. 데이터베이스에는 안 들어가요 |

1. 검사만 하기(아무것도 안 바뀌어요): `npm run import:data`
2. 진짜로 넣기: `npm run import:data -- --write`

같은 번호가 이미 있으면 새 내용으로 바뀌고, 지워지는 것은 없어요.
틀린 줄이 하나라도 있으면 줄 번호와 이유를 알려주고, 아무것도 넣지 않아요.

기준 사진은 `data/ref-photos` 폴더에 넣으면 위 명령이 같이 올려요(한 장 2MB 이하, JPEG·PNG·WebP). 이 폴더의 사진은 GitHub에 올라가지 않아요.

> ⚠️ TOP 30의 좌표는 장소(건물·공원) 기준이에요. `memo_coord` 에 "현장 확인 필요"라고 적힌 곳은
> 돌하르방과 50m 넘게 떨어져 있을 수 있고, 그러면 옆에 서 있어도 수집이 안 돼요.
> 좌표 고치는 법: 돌하르방 바로 옆에서 휴대폰 지도 앱의 현재 위치를 길게 눌러 좌표를 복사 → CSV의 `lat`, `lng` 를 바꾸고 `collected_on` 에 날짜를 적은 뒤 다시 넣어요.

### 전용 실루엣

그림은 `public/silhouettes/`, 원본 점은 `art/silhouettes/shapes.txt` 에 있어요(참고 사진의 윤곽을 따라 찍은 점).
점을 고친 뒤 `python art/silhouettes/build.py` 를 실행하면 그림이 새로 만들어져요.
이름과 실루엣의 짝은 `src/lib/server/silhouette.ts` 에 있어요. 이름을 바꾸면 여기도 바꿔야 해요.

### 테스트용 [예시] 데이터

`data/sample_dolharubang.csv` 는 바다 위 좌표의 가짜 데이터예요. 화면 시험용으로만 넣고, 나중에 SQL Editor에서 지워요:

```sql
delete from public.dolharubang where region = '예시';
```

## 6. 제보 승인하기 (관리자 화면 없이)

1. **Table Editor → reports**
2. `status` 가 `pending` 인 줄이 새 제보예요. `report-photos` 보관함(Storage)에서 사진도 볼 수 있어요.
3. 좌표 확인: **Table Editor → report_locations** 에서 같은 `report_id` 줄의 `lat`, `lng` 를 지도 앱에 붙여넣어 확인해요.
4. 결정:
   - 승인 → `status` 칸을 `approved` 로 바꾸고 저장
     - 새 제보: 자동으로 `dolharubang`에 "사용자 제보" 출처로 추가돼요
     - 정정 제보: 자동으로 그 돌하르방의 좌표가 바뀌어요
   - 거절 → `rejected` 로 바꾸고 저장
5. 필요하면 `admin_note` 에 메모를 남겨요.

> 제보자가 누구인지는 어떤 표에도 제보와 연결되어 있지 않아요. (하루 횟수 제한용 `report_quota` 에는 날짜별 개수만 있어요.)
> 단, 하루에 제보가 1건뿐이라면 날짜로 짐작할 수는 있어요. 이건 알려진 한계예요.
