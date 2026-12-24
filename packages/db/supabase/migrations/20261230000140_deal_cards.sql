-- The reads of custom pipelines (docs/77-crm-pipeline-plan «Custom pipelines and deals»).
--   1. crm_pipeline_viewer(viewer, key, contacts): the viewer's base role when it is admin or
--      sales and holds the key (and contacts.read when asked), else null. A teacher or an
--      assistant-based role gets null whatever its keys say.
--   2. crm_pipeline_name(name, read): no name for a blank one, and without inbox.read none for a
--      name of seven or more digits (Western, Arabic or Persian): it is the number itself.
--   3. crm_deal_cards(viewer, pipeline, owner_mode, owner, stage, after_at, after_id, limit, deal):
--      the open deals of one live pipeline whose contact the viewer may see
--      (crm_contacts_visible, whatever crm_contacts_enabled says); a deal with no contact for the
--      admin only. Each row carries its stage's count from the same query. stage null = the
--      board: the first `limit` of every stage; else one keyset page (limit + 1 rows) of that
--      stage, newest first. deal set = only that deal. The owner is the contact's chat owner.
--   4. crm_deals_of_conversation(viewer, conversation): the open deals of that chat's contact in
--      live pipelines, for the contact panel.
--   5. crm_deal_contacts(viewer, q): up to 20 contacts the viewer may see for the deal dialog,
--      by name, or by number for a viewer with inbox.read.
-- 3 to 5 need pipeline.read (pipeline.move for 5) and contacts.read. No switch is read: the API
-- answers 404 while the section is off. Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_deal_contacts(uuid, text),
--     public.crm_deals_of_conversation(uuid, uuid),
--     public.crm_deal_cards(uuid, uuid, text, uuid, uuid, timestamptz, uuid, int, uuid),
--     public.crm_pipeline_name(text, boolean), public.crm_pipeline_viewer(uuid, text, boolean);

set local lock_timeout = '5s';

create or replace function public.crm_pipeline_viewer(p_viewer uuid, p_key text, p_contacts boolean)
returns public.user_role
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_role uuid;
  v_base public.user_role;
begin
  select s.role_id, s.base into v_role, v_base from public.crm_inbox_scope(p_viewer, null) s;
  if v_role is null or v_base not in ('admin', 'sales')
    or not public.crm_inbox_holds(v_role, p_key)
    or (p_contacts and not public.crm_inbox_holds(v_role, 'contacts.read')) then
    return null;
  end if;
  return v_base;
end $$;

create or replace function public.crm_pipeline_name(p_name text, p_read boolean) returns text
  language sql immutable security definer set search_path = '' as $$
  select case
    when nullif(btrim(p_name), '') is null then null
    when not coalesce(p_read, false)
      and length(regexp_replace(p_name, '[^0-9٠-٩۰-۹]', '', 'g')) >= 7 then null
    else btrim(p_name) end
$$;

create or replace function public.crm_deal_cards(
  p_viewer uuid, p_pipeline uuid, p_owner_mode text, p_owner uuid, p_stage uuid,
  p_after_at timestamptz, p_after_id uuid, p_limit int, p_deal uuid
) returns table (
  deal_id uuid, stage_id uuid, title text, contact_id uuid, name text, phone text,
  owner_id uuid, channel public.conversation_channel, last_at timestamptz,
  created_at timestamptz, stage_count int
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_base public.user_role := public.crm_pipeline_viewer(p_viewer, 'pipeline.read', true);
  v_read boolean;
  v_limit int := least(greatest(coalesce(p_limit, 10), 1), 100);
begin
  if p_owner_mode is null or p_owner_mode not in ('all', 'mine', 'none', 'person') then
    raise exception 'crm_deal_cards: unknown owner mode %', p_owner_mode using errcode = '22023';
  end if;
  if v_base is null then
    return;
  end if;
  select s.can_read into v_read from public.crm_inbox_scope(p_viewer, null) s;
  return query
  with live as (
    select d.* from public.deals d
    join public.pipelines p on p.id = d.pipeline_id and p.archived_at is null
    where d.pipeline_id = p_pipeline and d.archived_at is null
      and (p_deal is null or d.id = p_deal)
  ), seen as (
    select v.contact_id, v.owner_id, v.last_contact_at
    from public.crm_contacts_visible(p_viewer,
      (select coalesce(array_agg(distinct o.contact_id), '{}') from live o
        where o.contact_id is not null)) v
  ), base as (
    select o.id, o.stage_id, o.title, o.contact_id,
      public.crm_pipeline_name(k.display_name, v_read) as name,
      case when v_read then (select i.external_id from public.contact_identities i
        where i.contact_id = o.contact_id and i.channel = 'whatsapp'
        order by i.external_id limit 1) end as phone,
      s.owner_id,
      (select cv.channel from public.conversations cv where cv.contact_id = o.contact_id
        order by cv.created_at desc, cv.id desc limit 1) as channel,
      coalesce(s.last_contact_at, o.created_at) as last_at, o.created_at
    from live o
    left join seen s on s.contact_id = o.contact_id
    left join public.contacts k on k.id = o.contact_id
    where s.contact_id is not null or (o.contact_id is null and v_base = 'admin')
  ), owned as (
    select b.* from base b
    where p_owner_mode = 'all'
      or (p_owner_mode = 'mine' and b.owner_id = p_viewer)
      or (p_owner_mode = 'none' and b.owner_id is null)
      or (p_owner_mode = 'person' and b.owner_id = p_owner)
  ), numbered as (
    select o.*,
      row_number() over (partition by o.stage_id order by o.last_at desc, o.id desc) as rn,
      (count(*) over (partition by o.stage_id))::int as n
    from owned o
  )
  select x.id, x.stage_id, x.title, x.contact_id, x.name, x.phone, x.owner_id, x.channel,
    x.last_at, x.created_at, x.n
  from numbered x
  where (p_stage is null and x.rn <= v_limit)
    or (p_stage is not null and x.stage_id = p_stage
      and (p_after_id is null or (x.last_at, x.id) < (p_after_at, p_after_id)))
  order by x.stage_id, x.last_at desc, x.id desc
  limit case when p_stage is null then null else v_limit + 1 end;
end $$;

create or replace function public.crm_deals_of_conversation(p_viewer uuid, p_conversation uuid)
returns table (
  deal_id uuid, pipeline_id uuid, pipeline_name text, stage_id uuid, stage_name text,
  title text, owner_id uuid
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_contact uuid;
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.read', true) is null then
    return;
  end if;
  select cv.contact_id into v_contact from public.conversations cv where cv.id = p_conversation;
  if v_contact is null then
    return;
  end if;
  return query
  select d.id, p.id, p.name, s.id, s.name, d.title, v.owner_id
  from public.crm_contacts_visible(p_viewer, array[v_contact]) v
  join public.deals d on d.contact_id = v.contact_id and d.archived_at is null
  join public.pipelines p on p.id = d.pipeline_id and p.archived_at is null
  join public.pipeline_stages s on s.id = d.stage_id
  order by p.position, p.id, s.position, d.created_at desc, d.id;
end $$;

create or replace function public.crm_deal_contacts(p_viewer uuid, p_q text)
returns table (contact_id uuid, name text, phone text, owner_id uuid)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_read boolean;
  v_fold text := public.search_fold(coalesce(p_q, ''));
  v_digits text := regexp_replace(coalesce(p_q, ''), '[^0-9]', '', 'g');
begin
  if public.crm_pipeline_viewer(p_viewer, 'pipeline.move', true) is null then
    return;
  end if;
  select s.can_read into v_read from public.crm_inbox_scope(p_viewer, null) s;
  return query
  with hits as (
    select k.id from public.contacts k
    where k.emptied_at is null
      and (v_fold = '' or k.search_text like '%' || v_fold || '%'
        or (v_read and length(v_digits) >= 3 and exists (select 1
          from public.contact_identities i where i.contact_id = k.id
            and i.channel = 'whatsapp' and i.external_id like '%' || v_digits || '%')))
    order by k.updated_at desc, k.id
    limit 200
  ), named as (
    select v.contact_id, v.owner_id, v.last_contact_at,
      public.crm_pipeline_name(k.display_name, v_read) as name,
      case when v_read then (select i.external_id from public.contact_identities i
        where i.contact_id = v.contact_id and i.channel = 'whatsapp'
        order by i.external_id limit 1) end as phone
    from public.crm_contacts_visible(p_viewer, (select array_agg(h.id) from hits h)) v
    join public.contacts k on k.id = v.contact_id
  )
  select n.contact_id, n.name, n.phone, n.owner_id from named n
  where n.name is not null or n.phone is not null or v_fold = ''
  order by n.last_contact_at desc nulls last, n.contact_id
  limit 20;
end $$;

revoke all on function public.crm_pipeline_viewer(uuid, text, boolean)
  from public, anon, authenticated;
revoke all on function public.crm_pipeline_name(text, boolean) from public, anon, authenticated;
revoke all on function public.crm_deal_cards(uuid, uuid, text, uuid, uuid, timestamptz, uuid,
  int, uuid) from public, anon, authenticated;
revoke all on function public.crm_deals_of_conversation(uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_deal_contacts(uuid, text) from public, anon, authenticated;
grant execute on function public.crm_pipeline_viewer(uuid, text, boolean) to service_role;
grant execute on function public.crm_pipeline_name(text, boolean) to service_role;
grant execute on function public.crm_deal_cards(uuid, uuid, text, uuid, uuid, timestamptz, uuid,
  int, uuid) to service_role;
grant execute on function public.crm_deals_of_conversation(uuid, uuid) to service_role;
grant execute on function public.crm_deal_contacts(uuid, text) to service_role;
