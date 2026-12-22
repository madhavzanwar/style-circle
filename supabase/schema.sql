-- StyleCircle database. Paste into Supabase > SQL Editor > Run. Safe to run twice.
create table if not exists events (
  id uuid primary key,
  code text unique not null,
  name text not null,
  occasion text not null,
  event_date date,
  host_name text not null,
  host_token_hash text not null,
  tries_used int not null default 0,
  created_at timestamptz not null
);
create table if not exists looks (
  id uuid primary key,
  event_id uuid not null references events(id) on delete cascade,
  friend_name text not null,
  outfit_title text not null,
  status text not null check (status in ('draft','pending','ready','failed')),
  display text not null default 'card' check (display in ('cutout','card')),
  label text not null default 'ai' check (label in ('ai','sample')),
  owner_token_hash text not null,
  person_path text,
  result_path text,
  mask_path text,
  use_card boolean not null default false,
  input_hash text,
  tryon_id text,
  error_code text,
  tries int not null default 0,
  attempt int not null default 0,
  replaces uuid,
  consent_at timestamptz not null,
  started_at timestamptz,
  checked_at timestamptz,
  created_at timestamptz not null
);
alter table looks add column if not exists mask_path text;
alter table looks add column if not exists use_card boolean not null default false;
create index if not exists looks_event on looks(event_id);
create table if not exists pieces (
  id uuid primary key,
  look_id uuid not null references looks(id) on delete cascade,
  position int not null check (position between 1 and 3),
  name text not null,
  category text not null,
  image_path text,
  pin_x real not null,
  pin_y real not null,
  tried_on boolean not null default false,
  unique (look_id, position)
);
create table if not exists votes (
  event_id uuid not null references events(id) on delete cascade,
  visitor_id text not null,
  look_id uuid not null references looks(id) on delete cascade,
  primary key (event_id, visitor_id)
);
create table if not exists likes (
  piece_id uuid not null references pieces(id) on delete cascade,
  visitor_id text not null,
  primary key (piece_id, visitor_id)
);
create table if not exists usage (id int primary key check (id = 1), used int not null default 0);
insert into usage (id, used) values (1, 0) on conflict do nothing;

-- Nobody can read the tables from a browser. Only our server (service role) can.
alter table events enable row level security;
alter table looks enable row level security;
alter table pieces enable row level security;
alter table votes enable row level security;
alter table likes enable row level security;
alter table usage enable row level security;

-- Takes one try, all or nothing, so two clicks can never spend two credits.
create or replace function claim_try(p_look uuid, p_friend int, p_event int, p_total int, p_hash text, p_now timestamptz)
returns text language plpgsql set search_path = public as $$
declare l looks; e events; u int;
begin
  select * into l from looks where id = p_look for update;
  if not found or l.status not in ('draft','failed') then return 'busy'; end if;
  if l.tries >= p_friend then return 'friend_limit'; end if;
  select * into e from events where id = l.event_id for update;
  if e.tries_used >= p_event then return 'event_limit'; end if;
  select used into u from usage where id = 1 for update;
  if u >= p_total then return 'total_limit'; end if;
  update usage set used = used + 1 where id = 1;
  update events set tries_used = tries_used + 1 where id = e.id;
  update looks set tries = tries + 1, attempt = attempt + 1, status = 'pending', started_at = p_now,
    checked_at = p_now, tryon_id = null, error_code = null, input_hash = p_hash where id = p_look;
  return 'ok';
end $$;

create or replace function fail_try(p_look uuid, p_code text)
returns boolean language plpgsql set search_path = public as $$
declare l looks;
begin
  select * into l from looks where id = p_look and status = 'pending' for update;
  if not found then return false; end if;
  update looks set status = 'failed', error_code = p_code, tries = greatest(0, tries - 1) where id = p_look;
  update events set tries_used = greatest(0, tries_used - 1) where id = l.event_id;
  update usage set used = greatest(0, used - 1) where id = 1;
  return true;
end $$;

revoke execute on function claim_try(uuid,int,int,int,text,timestamptz) from public, anon, authenticated;
revoke execute on function fail_try(uuid,text) from public, anon, authenticated;
grant execute on function claim_try(uuid,int,int,int,text,timestamptz) to service_role;
grant execute on function fail_try(uuid,text) to service_role;
grant select, insert, update, delete on events, looks, pieces, votes, likes, usage to service_role;
