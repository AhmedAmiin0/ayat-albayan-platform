-- The inbox's first switch-on state (docs/77-crm-inbox-plan, ownership rules). It touches only
-- rows still at their defaults (migration 20261222000100: status 'open' with no close and no
-- snooze; no assignee), so a chat someone already moved or assigned is never changed and a
-- second run changes nothing new.
--   * assignee: the lead's owner when the chat's contact has a lead with an enabled owner
--     (contacts.lead_id → leads.assigned_to). Claiming never writes leads.assigned_to.
--   * status from the phone's summary (thread_summaries: reactions and markers excluded):
--     the last message inbound and within 7 days → 'pending'; else the last message within
--     7 days → 'open'; else 'closed', closed at that message. An old chat where the family spoke
--     last is closed, not pending, so the seed never fills the auto-assign queue with history.
--     A chat with no summary keeps the default.
-- 1000 conversations per statement, keyset on id. The updates stamp updated_at only.
--
-- MANUAL ROLLBACK (data only, after the code rollback; the columns go with migration 100's):
--   update public.conversations set assignee_id = null, assigned_at = null, status = 'open',
--     closed_at = null, snoozed_until = null;

set local lock_timeout = '5s';

do $$
declare
  v_after uuid := '00000000-0000-0000-0000-000000000000';
  v_ids uuid[];
begin
  loop
    select array_agg(b.id order by b.id) into v_ids from (
      select c.id from public.conversations c where c.id > v_after order by c.id limit 1000
    ) b;
    exit when v_ids is null;
    v_after := v_ids[cardinality(v_ids)];

    update public.conversations c
      set assignee_id = o.owner, assigned_at = now()
      from (
        select x.id, l.assigned_to as owner
        from public.conversations x
        join public.contacts k on k.id = x.contact_id
        join public.leads l on l.id = k.lead_id
        join public.profiles p on p.id = l.assigned_to and p.disabled_at is null
        where x.id = any (v_ids)
      ) o
      where c.id = o.id
        and c.assignee_id is null and c.assigned_at is null;

    update public.conversations c
      set status = x.status::public.conversation_status,
        closed_at = case when x.status = 'closed' then x.last_message_at end
      from (
        select y.id, s.last_message_at,
          case
            when s.last_message_at < now() - interval '7 days' then 'closed'
            when s.last_direction = 'inbound' then 'pending'
            else 'open'
          end as status
        from public.conversations y
        join public.thread_summaries s on s.phone_e164::text = y.external_id
        where y.id = any (v_ids) and y.channel = 'whatsapp'
      ) x
      where c.id = x.id
        and c.status = 'open' and c.closed_at is null and c.snoozed_until is null
        and x.status <> 'open';
  end loop;
end $$;
