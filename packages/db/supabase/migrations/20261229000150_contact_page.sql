-- The contacts list (docs/77-crm-contacts-plan «Who sees whom», «Read path»). One rule for who
-- sees which chat, shared with the inbox:
--   1. crm_inbox_scope(viewer, as_role): the phase 2 visibility inputs, lifted out of
--      crm_inbox_page (migration 20261227000130) unchanged: the role whose keys apply, its base
--      role, whether it holds inbox.read, sees every chat (admin, sales, inbox.read_all), may
--      claim (inbox.claim), and a teacher's phones (teacher_thread_phones).
--   2. crm_inbox_page = migration 20261227000130's body, its visibility variables now read from
--      crm_inbox_scope; its query is untouched, so the inbox answers exactly as before.
--   3. crm_contacts_visible(viewer, ids): the live contacts this viewer may see, with each one's
--      owner (the assignee of its latest chat) and last contact. contacts.read is required and the
--      teacher role is refused whatever its keys say. The admin sees everyone. Anyone else sees a
--      contact when one of its chats passes the inbox rule (seen by everyone, a teacher's phone,
--      assigned to the viewer, or unassigned with inbox.claim), or when it has no chat row and the
--      viewer sees every chat; never a teacher-only contact (a teacher link, no guardian, no lead).
--      ids null = all; else only those (the API checks each id of a bulk, merge or view request).
--      A contact whose WhatsApp number is one of the academy's own (wa_numbers.display_phone_e164,
--      matched exactly, as every inbox read hides them) is never a contact.
--   4. crm_contacts_page(…): one keyset page (limit + 1 rows) over that set, filtered by search
--      (search_fold name, handle, digits of a number), tag, channel, stage, owner, a field value
--      and a built-in view, newest contact first.
--   5. crm_contacts_counts(viewer): the four built-in views' counts.
-- The viewer's keys come from role_permissions inside SQL, so the API cannot widen them. Service
-- role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   create or replace function public.crm_inbox_page(…) … with migration
--     20261227000130_inbox_page.sql's body, verbatim;
--   drop function if exists public.crm_contacts_counts(uuid),
--     public.crm_contacts_page(uuid, text, text, uuid, public.conversation_channel, text, uuid,
--       uuid, text, text, timestamptz, uuid, int),
--     public.crm_contacts_visible(uuid, uuid[]), public.crm_inbox_scope(uuid, text);
--   drop index if exists public.contact_identities_external_trgm_idx;

set local lock_timeout = '5s';

-- The search by digits inside a number («55 4412»).
create index if not exists contact_identities_external_trgm_idx on public.contact_identities
  using gin (external_id extensions.gin_trgm_ops);

create or replace function public.crm_inbox_scope(p_viewer uuid, p_as_role text)
returns table (
  role_id uuid, base public.user_role, can_read boolean, everyone boolean, claim boolean,
  phones text[]
)
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_role uuid := public.crm_inbox_role(p_viewer, p_as_role);
  v_base public.user_role;
  v_teacher uuid;
  v_phones text[] := '{}';
begin
  if v_role is null then
    return;
  end if;
  select r.base_role into v_base from public.roles r where r.id = v_role;
  if v_base = 'teacher' then
    select t.id into v_teacher from public.teachers t where t.profile_id = p_viewer;
    select coalesce(array_agg(x.phone_e164), '{}') into v_phones
      from public.teacher_thread_phones(v_teacher) x;
  end if;
  return query select v_role, v_base, public.crm_inbox_holds(v_role, 'inbox.read'),
    v_base in ('admin', 'sales') or public.crm_inbox_holds(v_role, 'inbox.read_all'),
    public.crm_inbox_holds(v_role, 'inbox.claim'), v_phones;
end $$;

create or replace function public.crm_inbox_page(
  p_viewer uuid, p_tab text, p_status public.conversation_status, p_assignee uuid,
  p_channel public.conversation_channel, p_as_role text, p_hide text[],
  p_after_at timestamptz, p_after_phone text, p_limit int
) returns table (
  conversation_id uuid, phone_e164 text, channel public.conversation_channel,
  status public.conversation_status, assignee_id uuid, assigned_at timestamptz,
  snoozed_until timestamptz, last_message_at timestamptz, my_unread int
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_role uuid;
  v_read boolean;
  v_everyone boolean;
  v_claim boolean;
  v_phones text[] := '{}';
begin
  if p_tab is null or p_tab not in ('mine', 'unassigned', 'all') then
    raise exception 'crm_inbox_page: unknown tab %', p_tab using errcode = '22023';
  end if;
  select s.role_id, s.can_read, s.everyone, s.claim, s.phones
    into v_role, v_read, v_everyone, v_claim, v_phones
    from public.crm_inbox_scope(p_viewer, p_as_role) s;
  if v_role is null or not v_read then
    return;
  end if;
  return query
  select c.id, s.phone_e164::text, c.channel, c.status, c.assignee_id, c.assigned_at,
    c.snoozed_until, s.last_message_at,
    (select count(*)::int from (select 1 from public.messages m
      where m.conversation_id = c.id and m.direction = 'inbound'
        and m.created_at > coalesce(rd.last_read_at, now() - interval '24 hours')
        and not public.message_is_reaction(m.interactive_payload)
      limit 100) u)
  from public.thread_summaries s
  join public.conversations c
    on c.channel = 'whatsapp' and c.external_id = s.phone_e164::text
  left join public.conversation_reads rd
    on rd.profile_id = p_viewer and rd.conversation_id = c.id
  where not (s.phone_e164::text = any (coalesce(p_hide, '{}')))
    and (v_everyone or s.phone_e164::text = any (v_phones) or c.assignee_id = p_viewer
      or (v_claim and c.assignee_id is null))
    and (p_tab <> 'mine' or c.assignee_id = p_viewer)
    and (p_tab <> 'unassigned' or (v_claim and c.assignee_id is null))
    and (p_status is null or c.status = p_status)
    and (p_assignee is null or c.assignee_id = p_assignee)
    and (p_channel is null or c.channel = p_channel)
    and (p_after_at is null
      or (s.last_message_at, s.phone_e164::text) < (p_after_at, p_after_phone))
  order by s.last_message_at desc, s.phone_e164 desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

create or replace function public.crm_contacts_visible(p_viewer uuid, p_ids uuid[])
returns table (contact_id uuid, owner_id uuid, last_contact_at timestamptz, has_chat boolean)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_role uuid;
  v_base public.user_role;
  v_read boolean;
  v_everyone boolean;
  v_claim boolean;
  v_phones text[];
  v_admin boolean;
begin
  select s.role_id, s.base, s.can_read, s.everyone, s.claim, s.phones
    into v_role, v_base, v_read, v_everyone, v_claim, v_phones
    from public.crm_inbox_scope(p_viewer, null) s;
  if v_role is null or v_base = 'teacher'
    or not public.crm_inbox_holds(v_role, 'contacts.read') then
    return;
  end if;
  v_admin := v_base = 'admin';
  if not v_admin and not v_read then
    return;
  end if;
  return query
  select k.id, lc.assignee_id, lc.last_at, lc.id is not null
  from public.contacts k
  left join lateral (
    select cv.id, cv.assignee_id, ts.last_message_at as last_at
    from public.conversations cv
    left join public.thread_summaries ts
      on cv.channel = 'whatsapp' and ts.phone_e164::text = cv.external_id
    where cv.contact_id = k.id
    order by ts.last_message_at desc nulls last, cv.created_at desc, cv.id desc
    limit 1
  ) lc on true
  where k.emptied_at is null
    and (p_ids is null or k.id = any (p_ids))
    and not exists (select 1 from public.contact_identities i
      join public.wa_numbers w on w.display_phone_e164 = i.external_id
      where i.contact_id = k.id and i.channel = 'whatsapp')
    and (v_admin or (
      not (k.teacher_id is not null and k.guardian_id is null and k.lead_id is null)
      and ((lc.id is null and v_everyone)
        or exists (select 1 from public.conversations cv where cv.contact_id = k.id
          and (v_everyone or cv.external_id = any (v_phones) or cv.assignee_id = p_viewer
            or (v_claim and cv.assignee_id is null))))));
end $$;

-- A family's stage is its best student's status (active, pending_renewal, trial,
-- pending_subscription, new, paused, expired, churned, in that order); a lead's its
-- lead status. «stage» reads 'student:<status>' or 'lead:<status>', null for neither.
create or replace function public.crm_contacts_page(
  p_viewer uuid, p_view text, p_search text, p_tag uuid, p_channel public.conversation_channel,
  p_stage text, p_owner uuid, p_field uuid, p_field_value text, p_digits text,
  p_after_at timestamptz, p_after_id uuid, p_limit int
) returns table (
  contact_id uuid, display_name text, lead_id uuid, guardian_id uuid, teacher_id uuid,
  owner_id uuid, last_contact_at timestamptz, phones text[], handles jsonb, tag_ids uuid[],
  stage text, student_code text
)
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_fold text := nullif(public.search_fold(coalesce(p_search, '')), '');
  v_handle text := nullif(lower(ltrim(btrim(coalesce(p_search, '')), '@')), '');
begin
  if p_view is null or p_view not in ('all', 'leads', 'guardians', 'unowned') then
    raise exception 'crm_contacts_page: unknown view %', p_view using errcode = '22023';
  end if;
  return query
  select k.id, k.display_name, k.lead_id, k.guardian_id, k.teacher_id, v.owner_id,
    v.last_contact_at,
    coalesce((select array_agg(i.external_id order by i.created_at) from public.contact_identities i
      where i.contact_id = k.id and i.channel = 'whatsapp'), '{}'),
    coalesce((select jsonb_agg(jsonb_build_object('channel', h.channel, 'handle', h.handle)
      order by h.created_at) from public.contact_handles h where h.contact_id = k.id), '[]'),
    coalesce((select array_agg(t.tag_id order by g.name) from public.contact_tags t
      join public.tags g on g.id = t.tag_id and g.archived_at is null
      where t.contact_id = k.id), '{}'),
    st.stage, st.code
  from public.crm_contacts_visible(p_viewer, null) v
  join public.contacts k on k.id = v.contact_id
  left join lateral (
    select coalesce(
      (select 'student:' || s.status from public.students s where s.guardian_id = k.guardian_id
        order by array_position(array['active', 'pending_renewal', 'trial',
          'pending_subscription', 'new', 'paused', 'expired', 'churned'], s.status::text),
          s.created_at limit 1),
      (select 'lead:' || l.status from public.leads l where l.id = k.lead_id)) as stage,
      (select s.code from public.students s where s.guardian_id = k.guardian_id
        order by s.created_at limit 1) as code
  ) st on true
  where (p_view <> 'leads' or (k.lead_id is not null and k.guardian_id is null))
    and (p_view <> 'guardians' or k.guardian_id is not null)
    and (p_view <> 'unowned' or v.owner_id is null)
    and (p_tag is null or exists (select 1 from public.contact_tags t
      where t.contact_id = k.id and t.tag_id = p_tag))
    and (p_channel is null
      or exists (select 1 from public.contact_identities i
        where i.contact_id = k.id and i.channel = p_channel)
      or exists (select 1 from public.contact_handles h
        where h.contact_id = k.id and h.channel = p_channel))
    and (p_stage is null or st.stage = p_stage)
    and (p_owner is null or v.owner_id = p_owner)
    and (p_field is null or exists (select 1 from public.contact_field_values f
      where f.contact_id = k.id and f.field_id = p_field
        and (p_field_value is null or f.value = p_field_value)))
    and (v_fold is null or k.search_text like '%' || v_fold || '%'
      or exists (select 1 from public.contact_handles h
        where h.contact_id = k.id and h.handle like '%' || v_handle || '%')
      or (p_digits is not null and exists (select 1 from public.contact_identities i
        where i.contact_id = k.id and i.external_id like '%' || p_digits || '%')))
    and (p_after_id is null
      or (coalesce(v.last_contact_at, '-infinity'::timestamptz), k.id)
        < (coalesce(p_after_at, '-infinity'::timestamptz), p_after_id))
  order by coalesce(v.last_contact_at, '-infinity'::timestamptz) desc, k.id desc
  limit least(greatest(coalesce(p_limit, 25), 1), 100) + 1;
end $$;

create or replace function public.crm_contacts_counts(p_viewer uuid)
returns table (all_count int, leads int, guardians int, unowned int)
  language sql stable security definer set search_path = '' as $$
  select count(*)::int,
    (count(*) filter (where k.lead_id is not null and k.guardian_id is null))::int,
    (count(*) filter (where k.guardian_id is not null))::int,
    (count(*) filter (where v.owner_id is null))::int
  from public.crm_contacts_visible(p_viewer, null) v
  join public.contacts k on k.id = v.contact_id
$$;

revoke all on function public.crm_inbox_scope(uuid, text) from public, anon, authenticated;
revoke all on function public.crm_contacts_visible(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.crm_contacts_page(uuid, text, text, uuid,
  public.conversation_channel, text, uuid, uuid, text, text, timestamptz, uuid, int)
  from public, anon, authenticated;
revoke all on function public.crm_contacts_counts(uuid) from public, anon, authenticated;
grant execute on function public.crm_inbox_scope(uuid, text) to service_role;
grant execute on function public.crm_contacts_visible(uuid, uuid[]) to service_role;
grant execute on function public.crm_contacts_page(uuid, text, text, uuid,
  public.conversation_channel, text, uuid, uuid, text, text, timestamptz, uuid, int)
  to service_role;
grant execute on function public.crm_contacts_counts(uuid) to service_role;
revoke all on function public.crm_inbox_page(uuid, text, public.conversation_status, uuid,
  public.conversation_channel, text, text[], timestamptz, text, int)
  from public, anon, authenticated;
grant execute on function public.crm_inbox_page(uuid, text, public.conversation_status, uuid,
  public.conversation_channel, text, text[], timestamptz, text, int) to service_role;
