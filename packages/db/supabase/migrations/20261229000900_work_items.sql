-- Heavy work as rows (docs/09 «Heavy work»; R-NFR-07, R-REP-03). One row of work_items is one
-- piece of slow work: it is written in the transaction of the change that causes it, so the work
-- exists iff the change committed, and what delivers it (apps/api common/jobs/work) can be lost at
-- any time.
-- States: open → done | failed | stopped. A held row carries a token and is due again when its hold
-- ends, so a dead process gives it back by that alone. (kind, key) is the dedup key (rule 8). Two
-- rows of one subject never run together, and a newer one replaces an older one nobody holds.
-- lesson_reports.paper_round counts how often a report asked for its PDF; the trigger below raises it
-- and writes the row `report.paper`, so none of the callers that set pdf_status knows the queue.
-- RLS on, no client grants: only the service role reads and writes. Times UTC.
-- Idempotent, expand-only: the previous API never reads any of it.

set local lock_timeout = '5s';

create table if not exists public.work_items (
  id bigint generated always as identity primary key,
  kind text not null,
  subject text not null,
  key text not null,
  payload jsonb not null default '{}'::jsonb,
  state text not null default 'open',
  due_at timestamptz not null default now(),
  first_due_at timestamptz not null default now(),
  useful_until timestamptz not null default now() + interval '14 days',
  tries int not null default 0,
  waits int not null default 0,
  token uuid,
  code text,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  constraint work_items_shape_check check (
    kind ~ '^[a-z_]{1,40}\.[a-z_]{1,40}$'
    and char_length(subject) between 1 and 200
    and char_length(key) between 1 and 300
    and jsonb_typeof(payload) = 'object'
    and octet_length(payload::text) <= 4096
    and tries >= 0 and waits >= 0
  ),
  constraint work_items_code_check check (code is null or code ~ '^[a-z][a-z0-9_]{0,59}$'),
  constraint work_items_state_check check (
    state in ('open', 'done', 'failed', 'stopped')
    and (state = 'open') = (ended_at is null)
    and (state = 'open' or token is null)
  )
);

comment on table public.work_items is
  'Heavy work waiting for a taker: written by enqueue_work, handed on by the API. Service role only.';

create unique index if not exists work_items_kind_key_idx on public.work_items (kind, key);
create index if not exists work_items_due_idx on public.work_items (kind, due_at, id)
  where state = 'open';
create index if not exists work_items_subject_idx on public.work_items (kind, subject, id)
  where state in ('open', 'failed');
create index if not exists work_items_ended_idx on public.work_items (ended_at)
  where state <> 'open';

alter table public.work_items enable row level security;
revoke all on public.work_items from anon, authenticated, service_role;
-- The API only counts rows itself (WorkRepo.failedSince); every write goes through a function.
grant select on public.work_items to service_role;

-- Called inside the function that makes the change. A known key adds nothing (null). A new item
-- closes older ones of its subject that nobody holds, failed ones too. p_options: {due_at}.
create or replace function public.enqueue_work(
  p_kind text, p_subject text, p_key text, p_payload jsonb, p_options jsonb default '{}'::jsonb
) returns bigint
  language plpgsql security definer set search_path = '' as $$
declare
  v_due timestamptz := coalesce((p_options ->> 'due_at')::timestamptz, now());
  v_id bigint;
begin
  insert into public.work_items (kind, subject, key, payload, due_at, first_due_at, useful_until)
  values (p_kind, p_subject, p_key, coalesce(p_payload, '{}'::jsonb), v_due, v_due,
          v_due + interval '14 days')
  on conflict (kind, key) do nothing
  returning id into v_id;
  if v_id is null then
    return null;
  end if;
  update public.work_items w
     set state = 'stopped', code = 'replaced', token = null, ended_at = now()
   where w.kind = p_kind and w.subject = p_subject and w.id < v_id
     and w.state in ('open', 'failed')
     and (w.token is null or w.due_at <= clock_timestamp());
  return v_id;
end
$$;

-- Many at once, in the order given: [{kind, subject, key, payload, due_at}]. Says how many are new.
create or replace function public.enqueue_work_items(p_items jsonb) returns int
  language sql security definer set search_path = '' as $$
  select count(public.enqueue_work(i.kind, i.subject, i.key, i.payload,
                                   jsonb_build_object('due_at', i.due_at)))::int
  from jsonb_to_recordset(p_items)
    as i(kind text, subject text, key text, payload jsonb, due_at timestamptz);
$$;

-- What may be handed on now, without holding it: the due and free items, the first kind first.
create or replace function public.due_work(p_kinds text[], p_limit int)
  returns table (id bigint, kind text, tries int)
  language sql stable security definer set search_path = '' as $$
  select w.id, w.kind, w.tries
  from public.work_items w
  where w.state = 'open' and w.kind = any(p_kinds)
    and w.due_at <= now() and w.useful_until > now()
    and not exists (select 1 from public.work_items o
                    where o.kind = w.kind and o.subject = w.subject and o.state = 'open'
                      and (o.id < w.id or o.id > w.id and o.token is not null and o.due_at > now()))
  order by array_position(p_kinds, w.kind), w.due_at, w.id
  limit least(greatest(p_limit, 1), 1000);
$$;

-- p: {lane, kinds (the most important first), at_once, take, hold_ms, id (one item only)}. One claim
-- a lane at a time, so the held rows are counted right and at_once holds over every process.
create or replace function public.claim_work(p jsonb) returns setof public.work_items
  language plpgsql security definer set search_path = '' as $$
declare
  v_kinds text[] := array(select jsonb_array_elements_text(p -> 'kinds'));
  v_id bigint := (p ->> 'id')::bigint;
  v_hold interval := make_interval(secs => (p ->> 'hold_ms')::numeric::float8 / 1000);
  v_now timestamptz;
  v_free int;
begin
  if (p ->> 'lane') is null or (p ->> 'at_once') is null
     or v_hold is null or v_hold <= interval '0' then
    raise exception 'claim_work: bad arguments' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('work_lane:' || (p ->> 'lane'), 0));
  v_now := clock_timestamp();
  select (p ->> 'at_once')::int - count(*) into v_free
    from public.work_items w
   where w.state = 'open' and w.kind = any(v_kinds)
     and w.token is not null and w.due_at > v_now;
  v_free := least(v_free, (p ->> 'take')::int);
  if v_free is null or v_free <= 0 then
    return;
  end if;
  return query
  with picked as (
    select w.id from public.work_items w
     where w.state = 'open' and w.kind = any(v_kinds) and (v_id is null or w.id = v_id)
       and w.due_at <= v_now and w.useful_until > v_now
       and not exists (select 1 from public.work_items o
                       where o.kind = w.kind and o.subject = w.subject and o.state = 'open'
                         and (o.id < w.id
                              or o.id > w.id and o.token is not null and o.due_at > v_now))
     order by array_position(v_kinds, w.kind), w.due_at, w.id
     limit v_free
       for update of w skip locked
  ), taken as (
    update public.work_items w
       set tries = w.tries + 1, token = gen_random_uuid(), due_at = v_now + v_hold
      from picked where w.id = picked.id
    returning w.*
  )
  select t.* from taken t order by array_position(v_kinds, t.kind), t.id;
end
$$;

-- p_result: {state: done | failed | retry | later | planned | returned, code, wait_ms}. Only the
-- token of the present hold counts: a process that came too late changes nothing (false). retry used
-- a try; later and returned give it back; planned starts the count again, so errors while an item
-- waits for its own time never add up. first_due_at starts again at a planned end and at the first
-- refusal, so an item that waited long for a process is not given up for its age. With a newer item
-- of its subject open, one that is not done ends as replaced. A failed one writes its event in the
-- same commit.
create or replace function public.finish_work(p_id bigint, p_token uuid, p_result jsonb)
  returns boolean
  language plpgsql security definer set search_path = '' as $$
declare
  v_state text := p_result ->> 'state';
  v_code text := p_result ->> 'code';
  v_now timestamptz := clock_timestamp();
  v_due timestamptz;
  v_item public.work_items;
begin
  if v_state is null
     or v_state not in ('done', 'failed', 'retry', 'later', 'planned', 'returned') then
    raise exception 'finish_work: bad state' using errcode = '22023';
  end if;
  select w.* into v_item from public.work_items w
   where w.id = p_id and w.token = p_token and w.state = 'open' for update;
  if not found then
    return false;
  end if;
  if v_state <> 'done' and exists (
    select 1 from public.work_items n
     where n.kind = v_item.kind and n.subject = v_item.subject and n.state = 'open'
       and n.id > v_item.id) then
    v_state := 'stopped';
    v_code := 'replaced';
  end if;

  if v_state in ('done', 'failed', 'stopped') then
    update public.work_items w
       set state = v_state, code = v_code, token = null, ended_at = v_now
     where w.id = p_id;
    if v_state = 'failed' then
      perform public.enqueue_domain_event('work_item.failed', jsonb_build_object(
        'item_id', p_id, 'kind', v_item.kind, 'subject', v_item.subject));
    end if;
    return true;
  end if;

  v_due := v_now
    + make_interval(secs => coalesce((p_result ->> 'wait_ms')::numeric, 0)::float8 / 1000);
  update public.work_items w
     set token = null, code = v_code, due_at = v_due,
         tries = case v_state when 'retry' then w.tries when 'planned' then 0
                              else greatest(w.tries - 1, 0) end,
         waits = case v_state when 'later' then w.waits + 1 when 'planned' then 0 else w.waits end,
         first_due_at = case when v_state = 'planned' then v_due
                             when v_state = 'later' and w.waits = 0 then v_now
                             else w.first_due_at end,
         useful_until = case when v_state = 'planned' then v_due + interval '14 days'
                             else w.useful_until end
   where w.id = p_id;
  return true;
end
$$;

-- Per kind: how much waits, is held and was given up, and since when the oldest due item waits.
create or replace function public.work_health()
  returns table (kind text, waiting int, held int, failed int, oldest_due_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select w.kind,
    (count(*) filter (where w.state = 'open' and (w.token is null or w.due_at <= now())))::int,
    (count(*) filter (where w.state = 'open' and w.token is not null and w.due_at > now()))::int,
    (count(*) filter (where w.state = 'failed'))::int,
    min(w.first_due_at) filter (where w.state = 'open' and w.first_due_at <= now())
  from public.work_items w
  where w.state in ('open', 'failed')
  group by w.kind order by w.kind;
$$;

-- An item nobody could take in time ends (too_late); done and stopped rows go after 7 days, failed
-- ones after 90. At most 5000 of each a call.
create or replace function public.clean_work_items() returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_late int;
  v_removed int;
begin
  update public.work_items w
     set state = 'stopped', code = 'too_late', token = null, ended_at = now()
   where w.id in (select o.id from public.work_items o
                  where o.state = 'open' and o.useful_until <= now()
                    and (o.token is null or o.due_at <= now())
                  limit 5000 for update skip locked);
  get diagnostics v_late = row_count;
  delete from public.work_items w
   where w.id in (select o.id from public.work_items o
                  where o.state <> 'open' and o.ended_at < now() - interval '7 days'
                    and (o.state <> 'failed' or o.ended_at < now() - interval '90 days')
                  limit 5000 for update skip locked);
  get diagnostics v_removed = row_count;
  return jsonb_build_object('late', v_late, 'removed', v_removed);
end
$$;

alter table public.lesson_reports
  add column if not exists paper_round int not null default 0,
  add column if not exists paper_quiet boolean not null default false;
comment on column public.lesson_reports.paper_round is
  'Raised each time the report asks for its PDF; the work item report.paper carries it.';
comment on column public.lesson_reports.paper_quiet is
  'It had no PDF yet in a restored copy: the PDF is made and nobody is told, also on a retry.';

create or replace function public.ask_report_paper() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.paper_round := old.paper_round + 1;
  perform public.enqueue_work('report.paper', new.id::text, new.id || ':' || new.paper_round,
    jsonb_build_object('report_id', new.id, 'round', new.paper_round));
  return new;
end
$$;

drop trigger if exists lesson_reports_ask_paper on public.lesson_reports;
create trigger lesson_reports_ask_paper before update of pdf_status on public.lesson_reports
  for each row when (new.pdf_status = 'pending' and old.pdf_status is distinct from new.pdf_status)
  execute function public.ask_report_paper();

-- A submitted report that waits for its PDF without an open item gets one; says how many (0 when
-- all is well).
create or replace function public.ask_missing_report_papers() returns int
  language sql security definer set search_path = '' as $$
  with raised as (
    update public.lesson_reports r set paper_round = r.paper_round + 1
     where r.status = 'submitted' and r.pdf_status in ('pending', 'rendering')
       and not exists (select 1 from public.work_items w
                       where w.kind = 'report.paper' and w.subject = r.id::text
                         and w.state = 'open')
    returning r.id, r.paper_round
  )
  select count(public.enqueue_work('report.paper', r.id::text, r.id || ':' || r.paper_round,
    jsonb_build_object('report_id', r.id, 'round', r.paper_round)))::int
  from raised r;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'enqueue_work(text, text, text, jsonb, jsonb)', 'enqueue_work_items(jsonb)',
    'due_work(text[], int)', 'claim_work(jsonb)', 'finish_work(bigint, uuid, jsonb)',
    'work_health()', 'clean_work_items()', 'ask_missing_report_papers()',
    'ask_report_paper()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- The reports that wait today.
select public.ask_missing_report_papers();

notify pgrst, 'reload schema';

-- MANUAL ROLLBACK (only after the code rollback):
--   drop trigger lesson_reports_ask_paper on public.lesson_reports;
--   drop function public.ask_report_paper(), public.ask_missing_report_papers(),
--     public.clean_work_items(), public.work_health(), public.finish_work(bigint, uuid, jsonb),
--     public.claim_work(jsonb), public.due_work(text[], int), public.enqueue_work_items(jsonb),
--     public.enqueue_work(text, text, text, jsonb, jsonb);
--   alter table public.lesson_reports drop column paper_round, drop column paper_quiet;
--   drop table public.work_items;
