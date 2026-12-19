-- The CRM inbox writes (docs/77-crm-inbox-plan Task 4). Each write and its domain event commit in
-- one transaction (enqueue_domain_event), so an event exists iff the change did:
--   * crm_inbox_seers(conversation, profiles, as_role): which of these people may see the chat, by
--     the rules of crm_inbox_page (migration 20261227000130); the API checks every read and
--     write by id.
--   * crm_inbox_tell(kind, payload, id): the outbox row, and a broadcast of {kind, payload} (ids
--     only) on the staff inbox topic, so open screens refresh. No Realtime schema (CI): no send.
--   * crm_inbox_take: a claim (crm_inbox_claim) that emits conversation.assigned.
--   * crm_inbox_assign: the admin's hand-over; null hands the chat back to the unassigned.
--   * crm_inbox_set_status: a compare-and-set on the old status (a lost race changes nothing).
--   * crm_inbox_add_note: a note and conversation.note_added (the note id is the event id).
--   * crm_inbox_wake_tell(now): due snoozes back to open, one event each, deduped by
--     'inbox-wake:<id>:<snoozed_until>'.
--   * crm_inbox_turns(): enabled salespeople, available or not, and their last assignment.
--   * crm_inbox_assign_queue(limit): what auto-assign takes: pending, unassigned WhatsApp chats
--     whose contact is a lead and not a family or a teacher, newest family message first, each
--     with its lead's owner when that profile is enabled (null: by turns). Families and the
--     history the seed closed never reach sales by themselves.
--   * crm_inbox_claim_many(pairs): the auto-assign batch; a chat claimed meanwhile is skipped and
--     the event is deduped by 'inbox-auto-assign:<conversation_id>'.
-- Claiming never writes leads.assigned_to: the lead owner stays apart (commissions).
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_inbox_claim_many(jsonb), public.crm_inbox_turns(),
--     public.crm_inbox_assign_queue(integer),
--     public.crm_inbox_wake_tell(timestamptz),
--     public.crm_inbox_add_note(uuid, uuid, text, uuid[]),
--     public.crm_inbox_set_status(uuid, public.conversation_status, public.conversation_status,
--       timestamptz),
--     public.crm_inbox_assign(uuid, uuid, uuid), public.crm_inbox_take(uuid, uuid),
--     public.crm_inbox_tell(text, jsonb, uuid), public.crm_inbox_seers(uuid, uuid[], text);

set local lock_timeout = '5s';

create or replace function public.crm_inbox_seers(
  p_conversation uuid, p_profiles uuid[], p_as_role text
) returns setof uuid
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_conv public.conversations%rowtype;
  v_viewer uuid;
  v_role uuid;
  v_base public.user_role;
  v_teacher uuid;
begin
  select * into v_conv from public.conversations c where c.id = p_conversation;
  if not found then
    return;
  end if;
  foreach v_viewer in array coalesce(p_profiles, '{}') loop
    v_role := public.crm_inbox_role(v_viewer, p_as_role);
    continue when v_role is null or not public.crm_inbox_holds(v_role, 'inbox.read');
    select r.base_role into v_base from public.roles r where r.id = v_role;
    if v_base in ('admin', 'sales') or public.crm_inbox_holds(v_role, 'inbox.read_all')
      or v_conv.assignee_id = v_viewer
      or (v_conv.assignee_id is null and public.crm_inbox_holds(v_role, 'inbox.claim')) then
      return next v_viewer;
      continue;
    end if;
    continue when v_base <> 'teacher' or v_conv.channel <> 'whatsapp';
    select t.id into v_teacher from public.teachers t where t.profile_id = v_viewer;
    if exists (select 1 from public.teacher_thread_phones(v_teacher) x
      where x.phone_e164::text = v_conv.external_id) then
      return next v_viewer;
    end if;
  end loop;
end $$;

create or replace function public.crm_inbox_tell(p_kind text, p_payload jsonb, p_id uuid)
returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(p_kind, p_payload, coalesce(p_id, gen_random_uuid()));
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('kind', p_kind, 'payload', p_payload),
      'crm_inbox_changed', 'inbox:staff', true);
  end if;
end $$;

create or replace function public.crm_inbox_take(p_conversation uuid, p_profile uuid)
returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.crm_inbox_claim(p_conversation, p_profile) then
    return false;
  end if;
  perform public.crm_inbox_tell('conversation.assigned', jsonb_build_object(
    'conversation_id', p_conversation, 'assignee_id', p_profile, 'by_id', p_profile), null);
  return true;
end $$;

create or replace function public.crm_inbox_assign(p_conversation uuid, p_profile uuid, p_by uuid)
returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.conversations c
    set assignee_id = p_profile,
      assigned_at = case when p_profile is null then null else now() end
    where c.id = p_conversation and c.assignee_id is distinct from p_profile;
  if not found then
    return false;
  end if;
  perform public.crm_inbox_tell('conversation.assigned', jsonb_build_object(
    'conversation_id', p_conversation, 'assignee_id', p_profile, 'by_id', p_by), null);
  return true;
end $$;

create or replace function public.crm_inbox_set_status(
  p_conversation uuid, p_from public.conversation_status, p_to public.conversation_status,
  p_until timestamptz
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.conversations c
    set status = p_to,
      snoozed_until = case when p_to = 'snoozed' then p_until end,
      closed_at = case when p_to = 'closed' then now() end
    where c.id = p_conversation and c.status = p_from;
  if not found then
    return false;
  end if;
  perform public.crm_inbox_tell('conversation.status_changed', jsonb_build_object(
    'conversation_id', p_conversation, 'status', p_to), null);
  return true;
end $$;

create or replace function public.crm_inbox_add_note(
  p_conversation uuid, p_author uuid, p_body text, p_mentions uuid[]
) returns table (id uuid, created_at timestamptz)
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_id uuid;
  v_at timestamptz;
begin
  insert into public.conversation_notes (conversation_id, author_id, body, mentions)
    values (p_conversation, p_author, p_body, coalesce(p_mentions, '{}'))
    returning conversation_notes.id, conversation_notes.created_at into v_id, v_at;
  perform public.crm_inbox_tell('conversation.note_added', jsonb_build_object(
    'conversation_id', p_conversation, 'note_id', v_id), v_id);
  return query select v_id, v_at;
end $$;

create or replace function public.crm_inbox_wake_tell(p_now timestamptz) returns setof uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  r record;
begin
  for r in
    with due as (
      select c.id, c.snoozed_until from public.conversations c
      where c.status = 'snoozed' and c.snoozed_until <= p_now
      order by c.snoozed_until
      limit 500
      for update skip locked
    )
    update public.conversations c set status = 'open', snoozed_until = null
      from due where c.id = due.id
      returning c.id, due.snoozed_until as was
  loop
    perform public.crm_inbox_tell('conversation.status_changed',
      jsonb_build_object('conversation_id', r.id, 'status', 'open'),
      md5('inbox-wake:' || r.id || ':' || extract(epoch from r.was))::uuid);
    return next r.id;
  end loop;
end $$;

-- conversations_assignee_assigned_idx serves each max().
create or replace function public.crm_inbox_turns()
returns table (profile_id uuid, available boolean, last_assigned_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select p.id, p.inbox_available,
    (select max(c.assigned_at) from public.conversations c where c.assignee_id = p.id)
  from public.profiles p
  where p.disabled_at is null and p.role = 'sales'
  order by p.id
$$;

-- conversations_auto_assign_idx narrows to the queue; contacts, leads, profiles and
-- thread_summaries are read by primary key.
create or replace function public.crm_inbox_assign_queue(p_limit integer)
returns table (conversation_id uuid, owner_id uuid)
  language sql stable security definer set search_path = '' as $$
  select c.id, p.id
  from public.conversations c
  join public.contacts k on k.id = c.contact_id
  join public.leads l on l.id = k.lead_id
  left join public.profiles p on p.id = l.assigned_to and p.disabled_at is null
  left join public.thread_summaries s on s.phone_e164::text = c.external_id
  where c.status = 'pending' and c.assignee_id is null and c.channel = 'whatsapp'
    and k.guardian_id is null and k.teacher_id is null
  order by s.last_inbound_at desc nulls last, c.id desc
  limit least(greatest(coalesce(p_limit, 0), 0), 100)
$$;

create or replace function public.crm_inbox_claim_many(p_pairs jsonb) returns setof uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  r record;
begin
  for r in
    select (e ->> 'conversation_id')::uuid as conv, (e ->> 'profile_id')::uuid as prof
    from jsonb_array_elements(coalesce(p_pairs, '[]'::jsonb)) e
    limit 100
  loop
    continue when not public.crm_inbox_claim(r.conv, r.prof);
    perform public.crm_inbox_tell('conversation.assigned', jsonb_build_object(
      'conversation_id', r.conv, 'assignee_id', r.prof, 'by_id', r.prof),
      md5('inbox-auto-assign:' || r.conv)::uuid);
    return next r.conv;
  end loop;
end $$;

revoke all on function public.crm_inbox_seers(uuid, uuid[], text)
  from public, anon, authenticated;
revoke all on function public.crm_inbox_tell(text, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.crm_inbox_take(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_inbox_assign(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_inbox_set_status(uuid, public.conversation_status,
  public.conversation_status, timestamptz) from public, anon, authenticated;
revoke all on function public.crm_inbox_add_note(uuid, uuid, text, uuid[])
  from public, anon, authenticated;
revoke all on function public.crm_inbox_wake_tell(timestamptz) from public, anon, authenticated;
revoke all on function public.crm_inbox_turns() from public, anon, authenticated;
revoke all on function public.crm_inbox_assign_queue(integer) from public, anon, authenticated;
revoke all on function public.crm_inbox_claim_many(jsonb) from public, anon, authenticated;
grant execute on function public.crm_inbox_seers(uuid, uuid[], text) to service_role;
grant execute on function public.crm_inbox_tell(text, jsonb, uuid) to service_role;
grant execute on function public.crm_inbox_take(uuid, uuid) to service_role;
grant execute on function public.crm_inbox_assign(uuid, uuid, uuid) to service_role;
grant execute on function public.crm_inbox_set_status(uuid, public.conversation_status,
  public.conversation_status, timestamptz) to service_role;
grant execute on function public.crm_inbox_add_note(uuid, uuid, text, uuid[]) to service_role;
grant execute on function public.crm_inbox_wake_tell(timestamptz) to service_role;
grant execute on function public.crm_inbox_turns() to service_role;
grant execute on function public.crm_inbox_assign_queue(integer) to service_role;
grant execute on function public.crm_inbox_claim_many(jsonb) to service_role;
