-- One list of people who asked for no marketing messages (docs/77 §8 «Broadcasts»: a broadcast
-- excludes people who opted out). A stop belongs to the person's address on a channel, not to a
-- lead: a family member who never was a lead can stop too, and every marketing sender asks this
-- one list.
--   * message_opt_outs: an open stop is a row with ended_at null; at most one open row per
--     (channel, external_id, topic). Ending a stop fills ended_*; a later stop is a new row, so
--     the history stays. message_id has no foreign key: a message may be deleted, the stop stays.
--   * Filled once from leads whose follow_up_paused_by = 'lead' (source import). A lead paused by
--     staff is not a stop of the person and is not copied.
--   * From then on a trigger on leads keeps it: follow_up_paused_by becoming 'lead' opens a stop
--     (source word) unless one is open; leaving 'lead' (staff resumed the follow-ups) ends the
--     open stop that came from the lead path (button, word, import), as today's resume does.
--     The webhook's stop() writes only that flag, so a stop during a rolling deploy (an old API
--     beside the new database) is still kept. Never fails the lead write: an error is a warning.
--   * A lead deleted while it had stopped itself ends that stop too: a later lead of the same
--     phone starts as today (only stops of the lead path; a family or staff stop stays).
--   * A phone that is not E.164 is skipped and counted in a notice, never guessed.
-- RLS on, no policy: only the service role reads or writes.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback; nothing older is replaced):
--   drop trigger if exists leads_opt_out_follow on public.leads;
--   drop trigger if exists leads_opt_out_follow_insert on public.leads;
--   drop trigger if exists leads_opt_out_end_on_delete on public.leads;
--   drop function if exists public.message_opt_outs_end_lead();
--   drop function if exists public.message_opt_outs_follow_lead();
--   drop table if exists public.message_opt_outs;

set local lock_timeout = '5s';

create table if not exists public.message_opt_outs (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('whatsapp', 'instagram', 'messenger')),
  external_id text not null check (char_length(external_id) between 1 and 200),
  topic text not null default 'marketing' check (topic in ('marketing')),
  source text not null check (source in ('button', 'word', 'family', 'staff', 'meta', 'import')),
  message_id uuid,
  by_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz,
  ended_by uuid references public.profiles (id) on delete set null,
  ended_source text
    check (ended_source in ('button', 'word', 'family', 'staff', 'meta', 'import')),
  constraint message_opt_outs_whatsapp_e164
    check (channel <> 'whatsapp' or external_id ~ '^\+[1-9][0-9]{6,14}$'),
  constraint message_opt_outs_ended_together
    check ((ended_at is null) = (ended_source is null))
);

create unique index if not exists message_opt_outs_open_key
  on public.message_opt_outs (channel, external_id, topic) where ended_at is null;
create index if not exists message_opt_outs_by_idx
  on public.message_opt_outs (by_id) where by_id is not null;
create index if not exists message_opt_outs_ended_by_idx
  on public.message_opt_outs (ended_by) where ended_by is not null;

alter table public.message_opt_outs enable row level security;
revoke all on public.message_opt_outs from public, anon, authenticated;
grant select, insert, update on public.message_opt_outs to service_role;

drop trigger if exists message_opt_outs_updated_at on public.message_opt_outs;
create trigger message_opt_outs_updated_at before update on public.message_opt_outs
  for each row execute function public.set_updated_at();

do $$
declare
  v_skipped int;
begin
  select count(*) into v_skipped from public.leads l
  where l.follow_up_paused_by = 'lead'
    and l.phone_e164::text !~ '^\+[1-9][0-9]{6,14}$';
  insert into public.message_opt_outs (channel, external_id, topic, source)
  select 'whatsapp', l.phone_e164::text, 'marketing', 'import'
  from public.leads l
  where l.follow_up_paused_by = 'lead' and l.phone_e164::text ~ '^\+[1-9][0-9]{6,14}$'
  on conflict (channel, external_id, topic) where ended_at is null do nothing;
  if v_skipped > 0 then
    raise notice 'message_opt_outs: % paused leads skipped, phone not E.164', v_skipped;
  end if;
end $$;

create or replace function public.message_opt_outs_follow_lead() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := new.phone_e164::text;
begin
  if v_phone !~ '^\+[1-9][0-9]{6,14}$' then
    raise warning 'message_opt_outs_follow_lead: lead % skipped, phone not E.164', new.id;
    return null;
  end if;
  if new.follow_up_paused_by = 'lead' then
    insert into public.message_opt_outs (channel, external_id, topic, source)
    values ('whatsapp', v_phone, 'marketing', 'word')
    on conflict (channel, external_id, topic) where ended_at is null do nothing;
    return null;
  end if;
  update public.message_opt_outs o
    set ended_at = now(), ended_source = 'staff'
    where o.channel = 'whatsapp' and o.external_id = v_phone and o.topic = 'marketing'
      and o.ended_at is null and o.source in ('button', 'word', 'import');
  return null;
exception when others then
  raise warning 'message_opt_outs_follow_lead: lead % left as it was: % (%)',
    new.id, sqlerrm, sqlstate;
  return null;
end $$;
revoke all on function public.message_opt_outs_follow_lead() from public, anon, authenticated;

drop trigger if exists leads_opt_out_follow on public.leads;
create trigger leads_opt_out_follow
  after update of follow_up_paused_by on public.leads
  for each row
  when (old.follow_up_paused_by is distinct from new.follow_up_paused_by
    and 'lead' in (old.follow_up_paused_by, new.follow_up_paused_by))
  execute function public.message_opt_outs_follow_lead();

drop trigger if exists leads_opt_out_follow_insert on public.leads;
create trigger leads_opt_out_follow_insert
  after insert on public.leads
  for each row when (new.follow_up_paused_by = 'lead')
  execute function public.message_opt_outs_follow_lead();

create or replace function public.message_opt_outs_end_lead() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.message_opt_outs o
    set ended_at = now(), ended_source = 'staff'
    where o.channel = 'whatsapp' and o.external_id = old.phone_e164::text
      and o.topic = 'marketing' and o.ended_at is null
      and o.source in ('button', 'word', 'import');
  return null;
exception when others then
  raise warning 'message_opt_outs_end_lead: lead % left as it was: % (%)',
    old.id, sqlerrm, sqlstate;
  return null;
end $$;
revoke all on function public.message_opt_outs_end_lead() from public, anon, authenticated;

drop trigger if exists leads_opt_out_end_on_delete on public.leads;
create trigger leads_opt_out_end_on_delete
  after delete on public.leads
  for each row when (old.follow_up_paused_by = 'lead')
  execute function public.message_opt_outs_end_lead();
