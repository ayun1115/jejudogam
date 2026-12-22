-- =====================================================================
-- 제주도감 2차 변경 (schema.sql 을 이미 실행한 프로젝트에 덧붙이는 SQL)
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 전체 붙여넣고 Run
-- 여러 번 실행해도 되도록 썼어요. 사용자 좌표를 저장하는 칸은 만들지 않아요.
-- =====================================================================

-- 1. 위치 인증: 한 번 쓴 촬영 토큰 번호 (다시 못 쓰게). 서버만 사용.
create table if not exists public.capture_token_uses (
  jti      uuid primary key,
  used_at  timestamptz not null default now()
);
alter table public.capture_token_uses enable row level security;
create index if not exists capture_token_uses_used_at_idx on public.capture_token_uses (used_at);

-- 2. 내 도감: 별명(나만 보임)과 사진 바꾼 시각. 별명은 금칙어 검사를 위해 서버만 고쳐요.
alter table public.collections
  add column if not exists alias text check (alias is null or char_length(alias) between 1 and 20),
  add column if not exists photo_updated_at timestamptz;

-- 3. 돌하르방 정보 확장 (CSV 칸과 같아요)
--    name = 통칭(많이 불리는 이름), official_name = 정식 명칭(없으면 빈칸)
alter table public.dolharubang
  add column if not exists official_name  text,
  add column if not exists location_desc  text,   -- 위치 설명
  add column if not exists origin         text,   -- 유래·역사
  add column if not exists pair_group     text,   -- 같이 서 있는 짝끼리 같은 값
  add column if not exists ref_photo_path text,   -- 기준 사진 (ref-photos 보관함 안 경로)
  add column if not exists source_detail  text;   -- 출처 (문헌, 직접 조사 등)
create index if not exists dolharubang_pair_group_idx on public.dolharubang (pair_group);

-- 4. 기준 사진 보관함 (비공개, 서버만 사용 — 정책 없음)
insert into storage.buckets (id, name, public)
values ('ref-photos', 'ref-photos', false)
on conflict (id) do nothing;

-- 5. 권한: 새 표는 서버(service_role)만. 앱 사용자는 접근 불가.
grant select, insert, update, delete on public.capture_token_uses to service_role;
revoke all on public.capture_token_uses from anon, authenticated;
-- collections 에서 앱 사용자가 직접 고칠 수 있는 칸은 여전히 memo 하나뿐 (별명은 서버 경유)
