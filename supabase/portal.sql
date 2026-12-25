-- Gifted Minds Scholars · Family Portal schema
-- Teacher (Ms. Wendy) signs in with Supabase Auth (email + password) and is listed in public.teachers.
-- Parents never sign in: they use a private family access code. Codes are stored only as SHA-256 hashes
-- and are checked inside SECURITY DEFINER functions, so the tables themselves are never readable without
-- a teacher login.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.teachers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Mrs. Bonnick',
  created_at timestamptz not null default now()
);

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  code_hash text not null unique,
  code_hint text not null,              -- first block of the code, e.g. "MAYA", so the teacher can tell codes apart
  phone text,
  email text,
  active boolean not null default true,
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40),
  grade text not null check (grade in ('prek','k','1','2','3','4','5')),
  avatar text not null default '🦉',
  goals text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists students_family_idx on public.students (family_id);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  session_date date not null default current_date,
  minutes int not null default 60 check (minutes between 5 and 600),
  format text not null default 'in-person' check (format in ('in-person','online')),
  skills jsonb not null default '[]'::jsonb,   -- [{ "s": "Reading", "k": "Short vowels", "l": 1|2|3 }]
  mood text,                                    -- emoji for how the session went
  notes text,
  home_tip text,
  shared boolean not null default true,         -- false = private teacher note, hidden from parents
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sessions_student_date_idx on public.sessions (student_id, session_date desc);

create table if not exists public.portal_attempts (
  id bigint generated always as identity primary key,
  ok boolean not null,
  at timestamptz not null default now()
);

-- ---------- helpers ----------
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.teachers where user_id = auth.uid());
$$;

create or replace function public.norm_code(p text)
returns text language sql immutable set search_path = public as $$
  select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

create or replace function public.hash_code(p text)
returns text language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(public.norm_code(p), 'sha256'), 'hex');
$$;

-- random readable code like MAYA-7K3Q-X9PD (no 0/O/1/I/L)
create or replace function public.make_code(p_name text)
returns text language plpgsql volatile set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  prefix text := left(regexp_replace(regexp_replace(upper(coalesce(p_name, '')), '^THE\s+', ''), '[^A-Z]', '', 'g'), 4);
  b bytea := extensions.gen_random_bytes(8);
  r text := '';
  i int;
begin
  if char_length(prefix) < 3 then prefix := 'GMS'; end if;
  for i in 0..7 loop
    r := r || substr(alphabet, (get_byte(b, i) % char_length(alphabet)) + 1, 1);
  end loop;
  return prefix || '-' || substr(r, 1, 4) || '-' || substr(r, 5, 4);
end $$;

-- ---------- RLS: only the teacher can touch the tables directly ----------
alter table public.teachers enable row level security;
alter table public.families enable row level security;
alter table public.students enable row level security;
alter table public.sessions enable row level security;
alter table public.portal_attempts enable row level security;

drop policy if exists teacher_self on public.teachers;
create policy teacher_self on public.teachers for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists teacher_all_families on public.families;
create policy teacher_all_families on public.families for all to authenticated using ((select public.is_teacher())) with check ((select public.is_teacher()));
drop policy if exists teacher_all_students on public.students;
create policy teacher_all_students on public.students for all to authenticated using ((select public.is_teacher())) with check ((select public.is_teacher()));
drop policy if exists teacher_all_sessions on public.sessions;
create policy teacher_all_sessions on public.sessions for all to authenticated using ((select public.is_teacher())) with check ((select public.is_teacher()));

revoke all on public.families, public.students, public.sessions, public.teachers, public.portal_attempts from anon;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists sessions_touch on public.sessions;
create trigger sessions_touch before update on public.sessions for each row execute function public.touch_updated_at();

-- ---------- teacher functions ----------
-- create a family; returns the plain code ONCE (only its hash is stored)
create or replace function public.create_family(p_name text, p_phone text default null, p_email text default null)
returns jsonb language plpgsql volatile security definer set search_path = public, extensions as $$
declare c text; fid uuid;
begin
  if not public.is_teacher() then raise exception 'not allowed'; end if;
  loop
    c := public.make_code(p_name);
    exit when not exists (select 1 from public.families where code_hash = public.hash_code(c));
  end loop;
  insert into public.families (name, code_hash, code_hint, phone, email)
  values (trim(p_name), public.hash_code(c), split_part(c, '-', 1), nullif(trim(p_phone), ''), nullif(trim(p_email), ''))
  returning id into fid;
  return jsonb_build_object('id', fid, 'code', c);
end $$;

create or replace function public.reset_family_code(p_family uuid)
returns text language plpgsql volatile security definer set search_path = public, extensions as $$
declare c text; n text;
begin
  if not public.is_teacher() then raise exception 'not allowed'; end if;
  select name into n from public.families where id = p_family;
  if n is null then raise exception 'family not found'; end if;
  loop
    c := public.make_code(n);
    exit when not exists (select 1 from public.families where code_hash = public.hash_code(c));
  end loop;
  update public.families set code_hash = public.hash_code(c), code_hint = split_part(c, '-', 1) where id = p_family;
  return c;
end $$;

-- ---------- parent function (anon): everything a family may see, by code ----------
create or replace function public.family_portal(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = public, extensions as $$
declare f public.families; recent int;
begin
  -- slow down guessing: at most 30 failed tries per minute across the site
  select count(*) into recent from public.portal_attempts where not ok and at > now() - interval '1 minute';
  if recent > 30 then perform pg_sleep(2); return jsonb_build_object('error', 'busy'); end if;

  select * into f from public.families where code_hash = public.hash_code(p_code) and active;
  if not found then
    insert into public.portal_attempts (ok) values (false);
    perform pg_sleep(0.8);
    return null;
  end if;
  insert into public.portal_attempts (ok) values (true);
  delete from public.portal_attempts where at < now() - interval '1 day';
  update public.families set last_seen = now() where id = f.id;

  return jsonb_build_object(
    'family', f.name,
    'students', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'first_name', s.first_name, 'grade', s.grade, 'avatar', s.avatar, 'goals', s.goals,
        'sessions', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', x.id, 'date', x.session_date, 'minutes', x.minutes, 'format', x.format,
            'skills', x.skills, 'mood', x.mood, 'notes', x.notes, 'home_tip', x.home_tip
          ) order by x.session_date desc, x.created_at desc)
          from public.sessions x where x.student_id = s.id and x.shared
        ), '[]'::jsonb)
      ) order by s.first_name)
      from public.students s where s.family_id = f.id and s.active
    ), '[]'::jsonb)
  );
end $$;

revoke all on function public.create_family(text, text, text) from public, anon;
revoke all on function public.reset_family_code(uuid) from public, anon;
revoke all on function public.make_code(text) from public, anon, authenticated;
grant execute on function public.create_family(text, text, text) to authenticated;
grant execute on function public.reset_family_code(uuid) to authenticated;
grant execute on function public.family_portal(text) to anon, authenticated;
grant execute on function public.is_teacher() to authenticated;

-- ---------- after Ms. Wendy's account exists (Auth > Users), make her the teacher: ----------
-- insert into public.teachers (user_id, name) select id, 'Mrs. Bonnick' from auth.users where email = 'HER-EMAIL' on conflict do nothing;
