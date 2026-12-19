-- The gated inbox list (docs/77-crm-inbox-plan, read path). Visibility is decided here from the
-- viewer's role and role_permissions, never from a flag the API passes, so the API cannot widen
-- it. Nobody sees less than today:
--   * today's set: admin and sales every WhatsApp chat; a teacher the phones of
--     teacher_thread_phones (the source of TeacherThreadsRepo.phones);
--   * plus the chats assigned to the viewer; plus the unassigned ones with inbox.claim; plus
--     every chat with inbox.read_all. Without inbox.read nothing (the inbox key itself).
-- Tabs filter that set: mine = assigned to the viewer; unassigned = no assignee (empty without
-- inbox.claim); all = the whole set. Preview-as (p_as_role 'sales' | 'teacher') takes the keys
-- and base role of that system role, and only when the viewer holds inbox.preview_as.
-- my_unread: the viewer's inbound messages after their read mark; with no mark the last 24
-- hours, as teacher_unread (migration 20261028000930). Counted up to 100 (a «99+» badge).
-- The list reads thread_summaries, the table under v_threads, for the two columns it needs.
-- Keyset on (last_message_at desc, phone_e164 desc): thread_summaries_page_idx.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_inbox_queue(), public.crm_inbox_team(),
--     public.crm_inbox_page(uuid, text, public.conversation_status, uuid,
--       public.conversation_channel, text, text[], timestamptz, text, int),
--     public.crm_inbox_role(uuid, text), public.crm_inbox_holds(uuid, text);

set local lock_timeout = '5s';

-- The system admin holds every grantable key whatever its rows say (migration 20261005000220).
create or replace function public.crm_inbox_holds(p_role uuid, p_key text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.roles r
    where r.id = p_role
      and ((r.is_system and r.key = 'admin')
        or exists (select 1 from public.role_permissions rp
          where rp.role_id = r.id and rp.permission = p_key)))
$$;

-- The role whose keys the page applies: the enabled viewer's own (role_id, else the system role
-- of profiles.role), or for a preview the system role p_as_role when the viewer may preview.
create or replace function public.crm_inbox_role(p_viewer uuid, p_as_role text) returns uuid
  language sql stable security definer set search_path = '' as $$
  select case
    when p_as_role is null then r.id
    when p_as_role in ('sales', 'teacher') and public.crm_inbox_holds(r.id, 'inbox.preview_as')
      then (select s.id from public.roles s where s.is_system and s.key = p_as_role)
  end
  from public.profiles p
  join public.roles r
    on (p.role_id is not null and r.id = p.role_id)
    or (p.role_id is null and r.is_system and r.base_role = p.role)
  where p.id = p_viewer and p.disabled_at is null
$$;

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
  v_role uuid := public.crm_inbox_role(p_viewer, p_as_role);
  v_base public.user_role;
  v_everyone boolean;
  v_claim boolean;
  v_teacher uuid;
  v_phones text[] := '{}';
begin
  if p_tab is null or p_tab not in ('mine', 'unassigned', 'all') then
    raise exception 'crm_inbox_page: unknown tab %', p_tab using errcode = '22023';
  end if;
  if v_role is null or not public.crm_inbox_holds(v_role, 'inbox.read') then
    return;
  end if;
  select r.base_role into v_base from public.roles r where r.id = v_role;
  v_claim := public.crm_inbox_holds(v_role, 'inbox.claim');
  v_everyone := v_base in ('admin', 'sales')
    or public.crm_inbox_holds(v_role, 'inbox.read_all');
  if v_base = 'teacher' then
    select t.id into v_teacher from public.teachers t where t.profile_id = p_viewer;
    select coalesce(array_agg(x.phone_e164), '{}') into v_phones
      from public.teacher_thread_phones(v_teacher) x;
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

-- The team strip: enabled admins and salespeople, their open and pending chats, last seen.
create or replace function public.crm_inbox_team()
returns table (
  profile_id uuid, full_name text, open_count int, last_seen_at timestamptz, available boolean
)
  language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name,
    (select count(*)::int from public.conversations c
      where c.assignee_id = p.id and c.status in ('open', 'pending')),
    pp.last_seen_at, p.inbox_available
  from public.profiles p
  left join public.profile_presence pp on pp.profile_id = p.id
  where p.disabled_at is null and p.role in ('admin', 'sales')
  order by p.full_name, p.id
$$;

-- The queue: unassigned open or pending chats, and the oldest unanswered family message.
create or replace function public.crm_inbox_queue()
returns table (unassigned int, oldest_unanswered_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select
    (select count(*)::int from public.conversations c
      where c.status in ('open', 'pending') and c.assignee_id is null
        and c.channel = 'whatsapp'),
    (select min(s.last_inbound_at) from public.conversations c
      join public.thread_summaries s on s.phone_e164::text = c.external_id
      where c.status = 'pending' and c.channel = 'whatsapp')
$$;

revoke all on function public.crm_inbox_holds(uuid, text) from public, anon, authenticated;
revoke all on function public.crm_inbox_role(uuid, text) from public, anon, authenticated;
revoke all on function public.crm_inbox_page(uuid, text, public.conversation_status, uuid,
  public.conversation_channel, text, text[], timestamptz, text, int)
  from public, anon, authenticated;
revoke all on function public.crm_inbox_team() from public, anon, authenticated;
revoke all on function public.crm_inbox_queue() from public, anon, authenticated;
grant execute on function public.crm_inbox_holds(uuid, text) to service_role;
grant execute on function public.crm_inbox_role(uuid, text) to service_role;
grant execute on function public.crm_inbox_page(uuid, text, public.conversation_status, uuid,
  public.conversation_channel, text, text[], timestamptz, text, int) to service_role;
grant execute on function public.crm_inbox_team() to service_role;
grant execute on function public.crm_inbox_queue() to service_role;
