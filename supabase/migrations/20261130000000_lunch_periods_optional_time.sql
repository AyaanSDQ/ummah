-- Lunch periods and optional event times.
--
-- 1. public.updates.lunch_audience  who a prayer is for: everyone, Lunch A or Lunch B.
--                                   Only prayers can be limited to a lunch.
-- 2. public.updates.date_only       the post has a date but no time. event_time then holds
--                                   12:00 noon on that date (noon, so the date stays the same
--                                   in every nearby time zone); the time itself is never shown.
-- 3. public.reader_lunch_preferences  each reader's lunch, Monday/Tuesday/Thursday/Friday and
--                                   Wednesday kept separately. Readers have no account, so a
--                                   row is keyed by a random id the app creates and keeps on
--                                   the device. The table itself is closed to the app: it is
--                                   read and written only through the two functions below, and
--                                   only by someone who already knows that id.
-- 4. The push trigger also sends lunch_audience and date_only.
--
-- Safe to run more than once. Existing posts become "everyone" with a time, as before.

alter table public.updates
  add column if not exists lunch_audience text not null default 'everyone',
  add column if not exists date_only boolean not null default false;

alter table public.updates drop constraint if exists updates_lunch_audience_valid;
alter table public.updates
  add constraint updates_lunch_audience_valid
    check (lunch_audience in ('everyone', 'a', 'b'));

alter table public.updates drop constraint if exists updates_lunch_only_for_prayers;
alter table public.updates
  add constraint updates_lunch_only_for_prayers
    check (lunch_audience = 'everyone' or type = 'prayer');

alter table public.updates drop constraint if exists updates_date_only_has_date;
alter table public.updates
  add constraint updates_date_only_has_date
    check (not date_only or event_time is not null);

-- ── Reader lunch choices ─────────────────────────────────────────────────

create table if not exists public.reader_lunch_preferences (
  reader_id uuid primary key,
  regular_lunch text check (regular_lunch in ('a', 'b')),     -- Monday, Tuesday, Thursday, Friday
  wednesday_lunch text check (wednesday_lunch in ('a', 'b')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- No policies and no grants: nobody can list, read or change rows directly.
alter table public.reader_lunch_preferences enable row level security;
revoke all on table public.reader_lunch_preferences from anon, authenticated;

create or replace function public.get_lunch_preferences(p_reader uuid)
returns table (regular_lunch text, wednesday_lunch text, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.regular_lunch, p.wednesday_lunch, p.updated_at
  from public.reader_lunch_preferences p
  where p.reader_id = p_reader;
$$;

create or replace function public.save_lunch_preferences(p_reader uuid, p_regular text, p_wednesday text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.reader_lunch_preferences as p (reader_id, regular_lunch, wednesday_lunch)
  values (p_reader, p_regular, p_wednesday)
  on conflict (reader_id) do update
    set regular_lunch = excluded.regular_lunch,
        wednesday_lunch = excluded.wednesday_lunch,
        updated_at = now();
$$;

revoke all on function public.get_lunch_preferences(uuid) from public;
revoke all on function public.save_lunch_preferences(uuid, text, text) from public;
grant execute on function public.get_lunch_preferences(uuid) to anon, authenticated;
grant execute on function public.save_lunch_preferences(uuid, text, text) to anon, authenticated;

-- ── Push notifications ───────────────────────────────────────────────────
-- Same trigger and same conditions as before (a new active post, or a post changed to
-- cancelled); the payload also says who the post is for and whether it has a time.

create or replace function public.notify_on_post_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  service_key text;
  event_name text;
begin
  if NEW.type = 'exec_meeting' then
    return NEW;
  end if;

  if TG_OP = 'INSERT' and NEW.status = 'active' then
    event_name := 'new_post';
  elsif TG_OP = 'UPDATE' and NEW.status = 'cancelled' and OLD.status is distinct from 'cancelled' then
    event_name := 'cancelled';
  else
    return NEW;
  end if;

  select decrypted_secret into service_key
  from vault.decrypted_secrets
  where name = 'trigger_service_role_key';

  if service_key is null then
    return NEW;
  end if;

  perform net.http_post(
    url := 'https://pympzzwlaveyhnzwfomb.supabase.co/functions/v1/notify-post',
    body := jsonb_build_object(
      'event', event_name,
      'id', NEW.id,
      'type', NEW.type,
      'title', NEW.title,
      'body', NEW.body,
      'location', NEW.location,
      'event_time', NEW.event_time,
      'recurrence', NEW.recurrence,
      'cancel_reason', NEW.cancel_reason,
      'lunch_audience', NEW.lunch_audience,
      'date_only', NEW.date_only
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || service_key
    ),
    timeout_milliseconds := 5000
  );

  return NEW;
end;
$$;
