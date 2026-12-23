-- 메일을 받을 사람 목록. Supabase 의 SQL Editor 에 이 파일 전체를 붙여 넣고 Run 을 한 번 누른다(여러 번 실행해도 안전하다).
-- 주소는 이 파일에 적지 않는다. 이 레포지토리는 공개라서, 실행한 뒤 Table Editor 의 subscribers 표에서 직접 넣는다.

create table if not exists public.subscribers (
  email text primary key check (email ~ '^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$'),
  name text not null default '',                  -- 누구인지 알아보기 위한 메모
  active boolean not null default true,           -- 평일 아침 메일을 받는다. 그만 받겠다고 하면 false 로 바꾼다
  tester boolean not null default false,          -- n8n 에서 직접 실행했을 때 [시험] 메일을 받는다
  created_at timestamptz not null default now()
);

-- 사이트 방문자는 이 표를 볼 수도 고칠 수도 없다. 비밀 키를 가진 n8n 만 읽는다
alter table public.subscribers enable row level security;
revoke all on public.subscribers from anon, authenticated;
grant select on public.subscribers to service_role;

select count(*) as people, count(*) filter (where active) as active, count(*) filter (where tester) as tester from public.subscribers;
