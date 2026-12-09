-- 보드게임 방 실시간 방(온라인 대전) — Supabase SQL Editor에 통째로 붙여넣고 Run 해요.
-- 서버에는 "누가 무슨 수를 뒀는지" 목록만 저장하고, 각 폰이 같은 규칙으로 판을 다시 그려요.
-- 로그인 없이 방 번호만 알면 들어올 수 있어요(친구끼리 쓰는 용도).

-- 방: 4자리 번호, 어떤 게임인지, 대기/진행/끝 상태, 카드 섞기용 공통 씨앗
create table if not exists public.rooms (
  code        text primary key check (code ~ '^[0-9]{4}$'),
  game        text not null check (game ~ '^[a-z0-9][a-z0-9-]{1,29}$'),
  status      text not null default 'wait' check (status in ('wait', 'play', 'done')),
  seed        integer not null default floor(random() * 2147483647)::int,
  host        text not null check (length(host) between 8 and 64),   -- 방을 만든 사람의 기기 id
  bots        smallint not null default 0 check (bots between 0 and 5), -- 데구리로 채울 자리 수
  created_at  timestamptz not null default now()
);

-- 자리: 방마다 0번부터. 같은 기기는 한 방에 한 자리만
create table if not exists public.seats (
  room        text not null references public.rooms(code) on delete cascade,
  seat        smallint not null check (seat between 0 and 5),
  client      text not null check (length(client) between 8 and 64),
  name        text not null check (length(name) between 1 and 12),
  joined_at   timestamptz not null default now(),
  primary key (room, seat),
  unique (room, client)
);

-- 수: 방마다 0번부터 차례로. 같은 번호는 하나만 들어가서, 동시에 두면 먼저 들어간 수만 남아요
create table if not exists public.moves (
  room        text not null references public.rooms(code) on delete cascade,
  seq         integer not null check (seq >= 0),
  seat        smallint not null check (seat between 0 and 5),
  action      jsonb not null check (length(action::text) <= 2000),
  created_at  timestamptz not null default now(),
  primary key (room, seq)
);

-- 이틀 지난 방은 새 방이 생길 때 같이 지워요(자리·수도 함께 지워져요)
create or replace function public.cleanup_old_rooms() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.rooms where created_at < now() - interval '2 days';
  return new;
end $$;
drop trigger if exists rooms_cleanup on public.rooms;
create trigger rooms_cleanup after insert on public.rooms for each statement execute function public.cleanup_old_rooms();

-- 권한: 누구나 읽고, 방·자리·수를 넣을 수 있어요. 방 상태 바꾸기와 자리 비우기도 돼요. 수는 고칠 수 없어요.
alter table public.rooms enable row level security;
alter table public.seats enable row level security;
alter table public.moves enable row level security;

drop policy if exists rooms_read on public.rooms;
drop policy if exists rooms_add on public.rooms;
drop policy if exists rooms_edit on public.rooms;
create policy rooms_read on public.rooms for select to anon, authenticated using (true);
create policy rooms_add  on public.rooms for insert to anon, authenticated with check (status = 'wait');
create policy rooms_edit on public.rooms for update to anon, authenticated using (true) with check (true);

drop policy if exists seats_read on public.seats;
drop policy if exists seats_add on public.seats;
drop policy if exists seats_leave on public.seats;
create policy seats_read  on public.seats for select to anon, authenticated using (true);
create policy seats_add   on public.seats for insert to anon, authenticated
  with check (exists (select 1 from public.rooms r where r.code = room and r.status = 'wait'));
create policy seats_leave on public.seats for delete to anon, authenticated
  using (exists (select 1 from public.rooms r where r.code = room and r.status = 'wait'));

drop policy if exists moves_read on public.moves;
drop policy if exists moves_add on public.moves;
create policy moves_read on public.moves for select to anon, authenticated using (true);
create policy moves_add  on public.moves for insert to anon, authenticated
  with check (exists (select 1 from public.rooms r where r.code = room and r.status = 'play'));

grant select, insert, update on public.rooms to anon, authenticated;
grant select, insert, delete on public.seats to anon, authenticated;
grant select, insert on public.moves to anon, authenticated;

-- 자리를 비울 때(삭제)도 어느 방인지 알려 주려면 지운 줄 전체가 필요해요
alter table public.seats replica identity full;

-- 실시간: 이 세 표가 바뀌면 방에 있는 폰들에 바로 알려 줘요
do $$
begin
  begin alter publication supabase_realtime add table public.rooms; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.seats; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.moves; exception when duplicate_object then null; end;
end $$;
