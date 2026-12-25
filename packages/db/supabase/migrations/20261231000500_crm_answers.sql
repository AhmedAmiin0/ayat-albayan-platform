-- Suggested answers in the staff inbox (docs/77 §8 «AI», phase 8). EXPAND ONLY: two new tables,
-- four functions and one more name in the Vault allow-list. Nothing is sent from here: a person
-- reads every draft, changes it and sends it through the existing sender.
--   * crm_ai_knowledge: the academy's own texts, the only source of a draft. `search` is the
--     stored fold (public.search_fold, migration 20261106000400) as a 'simple' tsvector, so
--     Arabic spelling variants match; `version` lets two editors never overwrite each other.
--   * crm_ai_answers: one row per draft or trial, unique per request id (a repeat answers the
--     same row). `text` is emptied after 90 days by crm_ai_answers_purge (a nightly API job);
--     the counts and token numbers stay for the use page. No client text is stored here.
--   * crm_ai_knowledge_find: the best few active texts for a question, at most 5.
--   * crm_answers_chat_kind: who the chat is with (new_client, student, teacher, family,
--     applicant, unknown); the API asks before anything leaves the server.
--   * crm_ai_answers_use: one month's counts, no names.
--   * integration_secret_key_ok: the list of 20261106001500 plus ANSWERS_API_KEY (Vault name
--     integration:ANSWERS_API_KEY, «التكاملات» › الردود المقترحة). Service role only.
-- RLS on both tables with no policy: anon and authenticated read and write nothing; the API uses
-- the service role and its own guards. Every function is security definer with an empty search
-- path, execute for the service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_ai_answers_use(timestamptz, timestamptz),
--     public.crm_ai_answers_purge(), public.crm_answers_chat_kind(uuid),
--     public.crm_ai_knowledge_find(text, int);
--   drop table if exists public.crm_ai_answers, public.crm_ai_knowledge;
--   select public.integration_secret_clear('ANSWERS_API_KEY');
--   then re-run the integration_secret_key_ok of 20261106001500.

set local lock_timeout = '5s';

create table if not exists public.crm_ai_knowledge (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 8000),
  active boolean not null default true,
  position int not null default 0 check (position between 0 and 10000),
  version int not null default 1 check (version >= 1),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    to_tsvector('simple'::regconfig, public.search_fold(title || ' ' || body))
  ) stored
);
create index if not exists crm_ai_knowledge_search_idx on public.crm_ai_knowledge
  using gin (search);
-- The page lists every text in its order; the search reads active ones only.
create index if not exists crm_ai_knowledge_position_idx on public.crm_ai_knowledge
  (position, id);
create index if not exists crm_ai_knowledge_created_by_idx on public.crm_ai_knowledge
  (created_by) where created_by is not null;
create index if not exists crm_ai_knowledge_updated_by_idx on public.crm_ai_knowledge
  (updated_by) where updated_by is not null;

drop trigger if exists crm_ai_knowledge_updated_at on public.crm_ai_knowledge;
create trigger crm_ai_knowledge_updated_at before update on public.crm_ai_knowledge
  for each row execute function public.set_updated_at();

create table if not exists public.crm_ai_answers (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('try', 'draft', 'auto')),
  conversation_id uuid references public.conversations (id) on delete set null,
  for_message_id uuid references public.messages (id) on delete set null,
  asked_by uuid references public.profiles (id) on delete set null,
  request_id uuid not null,
  state text not null check (state in ('shown', 'sent', 'changed', 'refused', 'handed_over')),
  text text check (text is null or char_length(text) <= 4000),
  sources uuid[] not null default '{}' check (cardinality(sources) <= 5),
  reason text check (reason is null or reason ~ '^[a-z_]{1,40}$'),
  tokens_in int not null default 0 check (tokens_in >= 0),
  tokens_out int not null default 0 check (tokens_out >= 0),
  created_at timestamptz not null default now(),
  constraint crm_ai_answers_request_key unique (request_id)
);
-- The month's counts read by created_at; the purge reads the texts still kept.
create index if not exists crm_ai_answers_created_idx on public.crm_ai_answers (created_at);
create index if not exists crm_ai_answers_kept_idx on public.crm_ai_answers (created_at)
  where text is not null;
create index if not exists crm_ai_answers_conversation_idx on public.crm_ai_answers
  (conversation_id) where conversation_id is not null;
create index if not exists crm_ai_answers_message_idx on public.crm_ai_answers
  (for_message_id) where for_message_id is not null;
create index if not exists crm_ai_answers_asked_by_idx on public.crm_ai_answers
  (asked_by) where asked_by is not null;

alter table public.crm_ai_knowledge enable row level security;
alter table public.crm_ai_answers enable row level security;
revoke all on table public.crm_ai_knowledge from public, anon, authenticated;
revoke all on table public.crm_ai_answers from public, anon, authenticated;

-- Each word of the folded question (3+ letters) ORed; ranked, active texts only, at most 5.
create or replace function public.crm_ai_knowledge_find(p_question text, p_limit int)
  returns table (id uuid, title text, body text)
  language sql stable security definer set search_path = '' as $$
  with words as (
    select pg_catalog.plainto_tsquery('simple'::pg_catalog.regconfig, w)::text as q
    from pg_catalog.regexp_split_to_table(
      public.search_fold(pg_catalog.left(coalesce(p_question, ''), 1000)), ' ') as w
    where pg_catalog.char_length(w) >= 3
  ), query as (
    select coalesce(pg_catalog.string_agg(q, ' | '), '')::pg_catalog.tsquery as q
    from words where q <> ''
  )
  select k.id, k.title, k.body
  from public.crm_ai_knowledge k, query
  where k.active and k.search operator(pg_catalog.@@) query.q
  order by pg_catalog.ts_rank(k.search, query.q) desc, k.position, k.id
  limit least(greatest(coalesce(p_limit, 3), 1), 5)
$$;

-- Student first (a student's own number is a guardian_phones row), then teacher (a teacher who is
-- also a parent stays a teacher, never drafted), family, applicant, and a lead that is not
-- converted; everything else is unknown and gets no draft.
create or replace function public.crm_answers_chat_kind(p_conversation uuid) returns text
  language sql stable security definer set search_path = '' as $$
  select case
    when c.id is null then 'unknown'
    when gp.student_id is not null then 'student'
    when ct.teacher_id is not null or t.id is not null then 'teacher'
    when ct.guardian_id is not null or gp.phone_e164 is not null then 'family'
    when ja.id is not null then 'applicant'
    when l.id is not null and l.status <> 'converted' then 'new_client'
    else 'unknown'
  end
  from (select p_conversation as id) x
  left join public.conversations c on c.id = x.id
  left join public.contacts ct on ct.id = c.contact_id
  left join public.guardian_phones gp
    on c.channel = 'whatsapp' and gp.phone_e164::text = c.external_id
  left join public.teachers t on c.channel = 'whatsapp' and t.phone_e164::text = c.external_id
  left join public.job_applicants ja
    on c.channel = 'whatsapp' and ja.phone_e164::text = c.external_id
  left join public.leads l on l.id = ct.lead_id
  limit 1
$$;

-- Nightly, in batches of 5,000: only the text goes; counts, tokens and sources stay.
create or replace function public.crm_ai_answers_purge() returns int
  language sql volatile security definer set search_path = '' as $$
  with due as (
    select a.id from public.crm_ai_answers a
    where a.text is not null and a.created_at < now() - interval '90 days'
    order by a.created_at
    limit 5000
  ), emptied as (
    update public.crm_ai_answers a set text = null
    from due where a.id = due.id
    returning a.id
  )
  select count(*)::int from emptied
$$;

create or replace function public.crm_ai_answers_use(p_from timestamptz, p_to timestamptz)
  returns table (
    drafts int, sent int, changed int, refused int, handed_over int,
    tokens_in bigint, tokens_out bigint
  )
  language sql stable security definer set search_path = '' as $$
  select
    (count(*) filter (where a.mode = 'draft' and a.state <> 'handed_over'))::int,
    (count(*) filter (where a.state = 'sent'))::int,
    (count(*) filter (where a.state = 'changed'))::int,
    (count(*) filter (where a.state = 'refused'))::int,
    (count(*) filter (where a.state = 'handed_over'))::int,
    coalesce(sum(a.tokens_in), 0)::bigint,
    coalesce(sum(a.tokens_out), 0)::bigint
  from public.crm_ai_answers a
  where a.created_at >= p_from and a.created_at < p_to
$$;

revoke execute on function public.crm_ai_knowledge_find(text, int) from public, anon, authenticated;
grant execute on function public.crm_ai_knowledge_find(text, int) to service_role;
revoke execute on function public.crm_answers_chat_kind(uuid) from public, anon, authenticated;
grant execute on function public.crm_answers_chat_kind(uuid) to service_role;
revoke execute on function public.crm_ai_answers_purge() from public, anon, authenticated;
grant execute on function public.crm_ai_answers_purge() to service_role;
revoke execute on function public.crm_ai_answers_use(timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.crm_ai_answers_use(timestamptz, timestamptz) to service_role;

create or replace function public.integration_secret_key_ok(p_key text) returns boolean
  language sql immutable set search_path = '' as $$
  select p_key = any (array[
    'WA_ACCESS_TOKEN', 'WA_APP_SECRET', 'WA_VERIFY_TOKEN', 'WA_CHAT_ACCESS_TOKEN', 'WA_CHAT_APP_SECRET',
    'LIVEKIT_API_KEY', 'LIVEKIT_API_SECRET', 'EXPO_ACCESS_TOKEN', 'WEB_PUSH_VAPID_PRIVATE_KEY',
    'KAPSO_API_KEY', 'KAPSO_WEBHOOK_SECRET', 'GOOGLE_CLIENT_SECRET',
    'WACRM_API_KEY', 'WACRM_WEBHOOK_SECRET', 'CALLS_TURN_SECRET',
    'STRIPE_API_KEY', 'STRIPE_WEBHOOK_SECRET', 'GIPHY_API_KEY',
    'EVOLUTION_API_KEY', 'MINIO_SECRET_KEY', 'ANSWERS_API_KEY'
  ]);
$$;

revoke execute on function public.integration_secret_key_ok(text) from public, anon, authenticated;
grant execute on function public.integration_secret_key_ok(text) to service_role;
