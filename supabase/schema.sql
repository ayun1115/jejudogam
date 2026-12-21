-- =====================================================================
-- 돌하르방 도감 — 데이터베이스 만들기 SQL
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여넣고 Run
-- 여러 번 실행해도 되도록 "없으면 만들기" 방식으로 썼어요.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 돌하르방 (우리가 직접 수집한 데이터 + 승인된 제보)
--    브라우저에서는 직접 읽을 수 없어요(정책 없음).
--    서버가 비밀 키로 읽어서, 안 채운 칸은 "?" 원으로만 바꿔서 보내요.
-- ---------------------------------------------------------------------
create table if not exists public.dolharubang (
  id            text primary key,                         -- 예: JJ-001
  name          text not null,
  region        text not null,                            -- 예: 제주시, 서귀포시
  lat           double precision not null check (lat between -90 and 90),
  lng           double precision not null check (lng between -180 and 180),
  description   text,
  features      text,
  collected_on  date,                                      -- 우리가 위치를 수집한 날
  source        text not null default 'direct' check (source in ('direct', 'report')),
  is_published  boolean not null default true,             -- false면 도감에 안 보임
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.dolharubang enable row level security;

-- ---------------------------------------------------------------------
-- 2. 닉네임 (나만 읽고 쓰기)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 2 and 12),
  updated_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "profiles: 내 것 읽기" on public.profiles;
create policy "profiles: 내 것 읽기" on public.profiles
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "profiles: 내 것 만들기" on public.profiles;
create policy "profiles: 내 것 만들기" on public.profiles
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "profiles: 내 것 고치기" on public.profiles;
create policy "profiles: 내 것 고치기" on public.profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 3. 내 수집 기록
--    만들기(수집 성공)는 위치 확인을 마친 서버만 할 수 있어요.
--    나는 내 기록을 읽고, 메모만 고치고, 지울 수 있어요.
-- ---------------------------------------------------------------------
create table if not exists public.collections (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references auth.users (id) on delete cascade,
  dolharubang_id  text not null references public.dolharubang (id) on delete cascade,
  memo            text check (char_length(memo) <= 500),
  collected_at    timestamptz not null default now(),
  photo_path      text,                                    -- Storage 안의 경로
  is_demo         boolean not null default false,          -- 데모 모드로 채운 칸
  unique (user_id, dolharubang_id)
);
alter table public.collections enable row level security;

drop policy if exists "collections: 내 것 읽기" on public.collections;
create policy "collections: 내 것 읽기" on public.collections
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "collections: 내 메모 고치기" on public.collections;
create policy "collections: 내 메모 고치기" on public.collections
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "collections: 내 것 지우기" on public.collections;
create policy "collections: 내 것 지우기" on public.collections
  for delete to authenticated using (user_id = auth.uid());

-- 고칠 수 있는 칸은 메모 하나뿐
revoke update on public.collections from anon, authenticated;
grant update (memo) on public.collections to authenticated;

-- ---------------------------------------------------------------------
-- 4. 제보 (서버만 저장, 관리자만 대시보드에서 봄)
--    제보자가 누구인지는 여기에 적지 않아요.
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id                      uuid primary key default gen_random_uuid(),
  kind                    text not null check (kind in ('new', 'correction')),
  target_dolharubang_id   text references public.dolharubang (id) on delete set null,
  name                    text,
  region                  text,
  description             text,
  photo_path              text,
  status                  text not null default 'pending'
                            check (status in ('pending', 'approved', 'rejected')),
  admin_note              text,                            -- 관리자 메모(선택)
  applied_dolharubang_id  text,                            -- 승인 후 반영된 돌하르방
  created_at              timestamptz not null default now(),
  reviewed_at             timestamptz,
  check (kind <> 'new' or name is not null),
  check (kind <> 'correction' or target_dolharubang_id is not null)
);
alter table public.reports enable row level security;
-- 정책 없음 = 브라우저에서는 읽기·쓰기 모두 불가

-- 제보 좌표 (소수점 4자리). 제보자 정보와 분리된 테이블.
create table if not exists public.report_locations (
  report_id  uuid primary key references public.reports (id) on delete cascade,
  lat        numeric(7, 4) not null check (lat between -90 and 90),
  lng        numeric(8, 4) not null check (lng between -180 and 180)
);
alter table public.report_locations enable row level security;

-- 하루 제보 횟수 세기. "어떤 제보인지"는 적지 않고 날짜별 개수만 남겨요.
create table if not exists public.report_quota (
  user_id  uuid not null references auth.users (id) on delete cascade,
  day      date not null default current_date,
  count    integer not null default 0 check (count >= 0),
  primary key (user_id, day)
);
alter table public.report_quota enable row level security;

-- ---------------------------------------------------------------------
-- 5. 제보 승인 자동 반영
--    대시보드에서 reports.status 를 'approved' 로 바꾸면:
--    - 새 제보(new): dolharubang 에 "사용자 제보" 출처로 추가
--    - 정정 제보(correction): 그 돌하르방의 좌표를 제보 좌표로 변경
-- ---------------------------------------------------------------------
create or replace function public.apply_report_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  loc       record;
  new_id    text;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    select lat, lng into loc from public.report_locations where report_id = new.id;
    if not found then
      raise exception '이 제보에는 좌표가 없어서 승인할 수 없어요 (report_id=%)', new.id;
    end if;

    if new.kind = 'new' then
      new_id := 'R-' || substr(replace(new.id::text, '-', ''), 1, 8);
      insert into public.dolharubang (id, name, region, lat, lng, description, collected_on, source)
      values (new_id, new.name, coalesce(new.region, '미분류'), loc.lat, loc.lng,
              new.description, current_date, 'report');
      new.applied_dolharubang_id := new_id;
    else
      update public.dolharubang
         set lat = loc.lat, lng = loc.lng, updated_at = now()
       where id = new.target_dolharubang_id;
      new.applied_dolharubang_id := new.target_dolharubang_id;
    end if;
    new.reviewed_at := now();

  elsif new.status = 'rejected' and old.status is distinct from 'rejected' then
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists reports_apply_review on public.reports;
create trigger reports_apply_review
  before update of status on public.reports
  for each row execute function public.apply_report_review();

-- 이 함수는 트리거 전용 — 바깥에서 직접 부르지 못하게
revoke all on function public.apply_report_review() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. 사진 보관함 (Storage) — 둘 다 비공개
--    capture-photos/<사용자ID>/<파일> : 내가 찍은 도감 사진 (나만 보기)
--    report-photos/<제보ID>/<파일>    : 제보 사진 (관리자만)
--    올리기는 서버만 해요.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('capture-photos', 'capture-photos', false),
       ('report-photos', 'report-photos', false)
on conflict (id) do nothing;

drop policy if exists "capture-photos: 내 사진 보기" on storage.objects;
create policy "capture-photos: 내 사진 보기" on storage.objects
  for select to authenticated
  using (bucket_id = 'capture-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "capture-photos: 내 사진 지우기" on storage.objects;
create policy "capture-photos: 내 사진 지우기" on storage.objects
  for delete to authenticated
  using (bucket_id = 'capture-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- 7. API 접근 권한 (필요한 것만 직접 열어요)
--    새 프로젝트에서 "새 테이블을 자동으로 API에 공개"를 끈 경우에도 작동하도록,
--    누가 어떤 표에 접근할 수 있는지 여기서 정해요. (실제 행 단위 제한은 위의 RLS 정책)
--    - service_role: 서버 전용 비밀 키. 모든 표 사용 가능
--    - authenticated: 앱 사용자(익명 포함). 내 닉네임·내 수집 기록만
--    - anon: 로그인 전 상태. 아무 표도 못 씀
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.dolharubang, public.profiles, public.collections,
  public.reports, public.report_locations, public.report_quota
  to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke all on
  public.dolharubang, public.reports, public.report_locations, public.report_quota
  from anon, authenticated;
revoke all on public.profiles, public.collections from anon;
-- 기본으로 붙는 강한 권한(표 비우기 등)은 앱 사용자에게서 빼요
revoke truncate, references, trigger on public.profiles, public.collections from authenticated;

grant select, insert on public.profiles to authenticated;
grant update (nickname, updated_at) on public.profiles to authenticated;
grant select, delete on public.collections to authenticated;
-- (collections 의 update 는 위 3번에서 memo 칸만 허용)

-- ---------------------------------------------------------------------
-- 8. 검색을 빠르게 하는 색인
-- ---------------------------------------------------------------------
create index if not exists reports_status_idx on public.reports (status);
create index if not exists collections_user_idx on public.collections (user_id);
