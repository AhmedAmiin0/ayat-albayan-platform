-- The sales pipeline on lead statuses (docs/77-crm-pipeline-plan Task 2, «Who is on the board»).
--   1. crm_pipeline_on(): crm_pipeline_enabled, false unless the setting is the boolean true. The
--      one SQL reader of the switch (the lead status trigger, migration 110).
--   2. crm_pipeline_cards(viewer, owner_mode, owner, stage, after_at, after_id, limit, lead): one card
--      per lead, the academy's own numbers left out. Each row carries its stage's count from the
--      same query, so a count always equals its rows. stage null = the board: the first `limit`
--      cards of every stage; else one keyset page (limit + 1 rows) of that stage, newest first.
--      lead set = only that lead (a move reads its facts again through the same rule).
--      The owner is the assignee of the latest chat of the lead's contact (the order of
--      crm_contacts_visible, migration 20261229000150), else of the chat on the lead's own
--      number. Nothing without pipeline.read on an admin or sales base role, whatever the keys of
--      a teacher or assistant role say; no phone and no last message without inbox.read; the
--      goal only with leads.read or for the lead's own sales owner.
--   3. crm_pipeline_trials(viewer, leads): the trial-shaped lessons of each lead's family
--      (converted_guardian_id, else guardian_phones by the lead's phone), with the predicate of
--      migration 20261015000442; leads in «converted» are skipped.
-- No switch is read by 2 and 3: the API answers 404 while the section is off. Service role only.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_pipeline_trials(uuid, uuid[]),
--     public.crm_pipeline_name(text, boolean),
--     public.crm_pipeline_cards(uuid, text, uuid, public.lead_status, timestamptz, uuid, int, uuid),
--     public.crm_pipeline_on();

set local lock_timeout = '5s';

create or replace function public.crm_pipeline_on() returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.value = 'true'::jsonb from public.settings s
     where s.key = 'crm_pipeline_enabled' and jsonb_typeof(s.value) = 'boolean'
  ), false)
$$;

-- No SET clause, so the planner inlines it; the built-in functions are named with their schema
-- instead (nullif and coalesce are syntax, not functions).
create or replace function public.crm_pipeline_name(p_name text, p_read boolean) returns text
  language sql immutable as $$
  select case when p_read
      or pg_catalog.length(pg_catalog.regexp_replace(coalesce(p_name, ''), '[^0-9٠-٩۰-۹]', '',
        'g')) < 7
    then nullif(pg_catalog.btrim(p_name), '') end
$$;

create or replace function public.crm_pipeline_cards(
  p_viewer uuid, p_owner_mode text, p_owner uuid, p_stage public.lead_status,
  p_after_at timestamptz, p_after_id uuid, p_limit int, p_lead uuid
) returns table (
  lead_id uuid, status public.lead_status, name text, phone text, owner_id uuid,
  assigned_to uuid, last_at timestamptz, goal text, last_body text,
  last_direction public.message_direction, last_media_mime text, family text,
  subscribed boolean, other_lead boolean, follow_up_paused boolean, follow_up_stage int,
  last_inbound_at timestamptz, created_at timestamptz, stage_count int
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_role uuid;
  v_base public.user_role;
  v_read boolean;
  v_goal boolean;
  v_limit int := least(greatest(coalesce(p_limit, 10), 1), 100);
begin
  if p_owner_mode is null or p_owner_mode not in ('all', 'mine', 'none', 'person') then
    raise exception 'crm_pipeline_cards: unknown owner mode %', p_owner_mode
      using errcode = '22023';
  end if;
  if (p_after_at is null) <> (p_after_id is null) then
    raise exception 'crm_pipeline_cards: a cursor needs its time and its id'
      using errcode = '22023';
  end if;
  select s.role_id, s.base, s.can_read into v_role, v_base, v_read
    from public.crm_inbox_scope(p_viewer, null) s;
  if v_role is null or v_base not in ('admin', 'sales')
    or not public.crm_inbox_holds(v_role, 'pipeline.read') then
    return;
  end if;
  v_goal := public.crm_inbox_holds(v_role, 'leads.read');
  return query
  with base as (
    select l.id, l.status,
      coalesce(public.crm_pipeline_name(l.name, v_read), public.crm_pipeline_name(g.name, v_read))
        as name,
      case when v_read then l.phone_e164::text end as phone, oc.assignee_id as owner_id,
      l.assigned_to,
      coalesce(ts.last_message_at, l.last_inbound_at, l.created_at) as last_at,
      case when v_goal or l.assigned_to = p_viewer
        then nullif(btrim(l.qualification ->> 'goal'), '') end as goal,
      case when v_read then ts.last_body end as last_body,
      case when v_read then ts.last_direction end as last_direction,
      case when v_read then ts.last_media_mime end as last_media_mime,
      case when fam.guardian_id is not null then 'family'
        when exists (select 1 from public.teachers t where t.phone_e164 = l.phone_e164::text)
          then 'teacher'
        else 'none' end as family,
      fam.guardian_id is not null and exists (select 1 from public.students s
        join public.subscriptions b on b.student_id = s.id
        where s.guardian_id = fam.guardian_id
          and b.status not in ('trial', 'cancelled')) as subscribed,
      exists (select 1 from public.contacts k where k.id = ci.contact_id
        and k.lead_id is not null and k.lead_id <> l.id) as other_lead,
      l.follow_up_paused, l.follow_up_stage, l.last_inbound_at, l.created_at
    from public.leads l
    left join lateral (
      select coalesce(l.converted_guardian_id, (select gp.guardian_id
        from public.guardian_phones gp where gp.phone_e164 = l.phone_e164::text
        order by gp.is_primary desc, gp.created_at limit 1)) as guardian_id
    ) fam on true
    left join public.guardians g on g.id = fam.guardian_id
    left join public.thread_summaries ts on ts.phone_e164::text = l.phone_e164::text
    left join lateral (
      select i.contact_id from public.contact_identities i
      where i.channel = 'whatsapp' and i.external_id = l.phone_e164::text
      limit 1
    ) ci on true
    left join lateral (
      select cv.assignee_id
      from public.conversations cv
      left join public.thread_summaries cs
        on cv.channel = 'whatsapp' and cs.phone_e164::text = cv.external_id
      where (ci.contact_id is not null and cv.contact_id = ci.contact_id)
        or (ci.contact_id is null and cv.channel = 'whatsapp'
          and cv.external_id = l.phone_e164::text)
      order by cs.last_message_at desc nulls last, cv.created_at desc, cv.id desc
      limit 1
    ) oc on true
    where (p_lead is null or l.id = p_lead)
      and (p_stage is null or l.status = p_stage)
      and not exists (select 1 from public.wa_numbers w
        where w.display_phone_e164 = l.phone_e164::text)
  ), owned as (
    select b.* from base b
    where p_owner_mode = 'all'
      or (p_owner_mode = 'mine' and b.owner_id = p_viewer)
      or (p_owner_mode = 'none' and b.owner_id is null)
      or (p_owner_mode = 'person' and b.owner_id = p_owner)
  ), numbered as (
    select o.*, row_number() over (partition by o.status order by o.last_at desc, o.id desc) as rn,
      (count(*) over (partition by o.status))::int as n
    from owned o
  )
  select x.id, x.status, x.name, x.phone, x.owner_id, x.assigned_to, x.last_at, x.goal,
    x.last_body, x.last_direction, x.last_media_mime, x.family, x.subscribed, x.other_lead,
    x.follow_up_paused, x.follow_up_stage, x.last_inbound_at, x.created_at, x.n
  from numbered x
  where (p_stage is null and x.rn <= v_limit)
    or (p_stage is not null and x.status = p_stage
      and (p_after_id is null or (x.last_at, x.id) < (p_after_at, p_after_id)))
  order by x.status, x.last_at desc, x.id desc
  limit case when p_stage is null then null else v_limit + 1 end;
end $$;

create or replace function public.crm_pipeline_trials(p_viewer uuid, p_leads uuid[])
returns table (
  lead_id uuid, lesson_id uuid, status public.lesson_status,
  attendance public.attendance, starts_at timestamptz, ends_at timestamptz
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_role uuid;
  v_base public.user_role;
begin
  select s.role_id, s.base into v_role, v_base from public.crm_inbox_scope(p_viewer, null) s;
  if v_role is null or v_base not in ('admin', 'sales')
    or not public.crm_inbox_holds(v_role, 'pipeline.read') then
    return;
  end if;
  return query
  select l.id, ls_l.id, ls_l.status, ls.attendance, ls_l.starts_at, ls_l.ends_at
  from public.leads l
  cross join lateral (
    select coalesce(l.converted_guardian_id, (select gp.guardian_id
      from public.guardian_phones gp where gp.phone_e164 = l.phone_e164::text
      order by gp.is_primary desc, gp.created_at limit 1)) as guardian_id
  ) fam
  join public.students s on s.guardian_id = fam.guardian_id
  join public.lesson_students ls on ls.student_id = s.id
  join public.lessons ls_l on ls_l.id = ls.lesson_id
  left join public.schedule_rules r on r.id = ls_l.rule_id
  where l.id = any (coalesce(p_leads, '{}'))
    and l.status <> 'converted'
    and (r.package = 'trial'
      or (ls_l.rule_id is null and not ls_l.instant and ls_l.makeup_of_id is null
        and not ls.chargeable))
  order by l.id, ls_l.starts_at;
end $$;

revoke all on function public.crm_pipeline_on() from public, anon, authenticated;
revoke all on function public.crm_pipeline_name(text, boolean) from public, anon, authenticated;
revoke all on function public.crm_pipeline_cards(uuid, text, uuid, public.lead_status,
  timestamptz, uuid, int, uuid) from public, anon, authenticated;
revoke all on function public.crm_pipeline_trials(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.crm_pipeline_on() to service_role;
grant execute on function public.crm_pipeline_name(text, boolean) to service_role;
grant execute on function public.crm_pipeline_cards(uuid, text, uuid, public.lead_status,
  timestamptz, uuid, int, uuid) to service_role;
grant execute on function public.crm_pipeline_trials(uuid, uuid[]) to service_role;
