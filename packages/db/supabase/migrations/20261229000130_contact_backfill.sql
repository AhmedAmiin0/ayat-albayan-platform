-- Everyone has a contact (docs/77-crm-contacts-plan «Everyone has a contact»). Leads and guardians
-- with a phone but no message have none today.
--   1. crm_contact_chat_ensure(phone, assignee): the phone's contact (crm_contact_ensure, with its
--      precedence) and a WhatsApp chat row. A chat made here has no message, so it starts
--      'closed' with no assignee unless one is given: crm_inbox_team and crm_inbox_queue count
--      open and pending chats only, and the inbox page reads thread_summaries, so it shows nowhere
--      until the person writes (the inbound trigger reopens it) or staff write first (migration
--      20261229000140 leaves it open). An existing chat keeps its status and assignee. Under the
--      per-phone advisory lock of thread_summary_refresh, so it never races the message path.
--   2. crm_contacts_backfill(batch): one batch of lead and guardian_phones numbers with no
--      WhatsApp identity yet; answers how many got one. A number that fails (a record the
--      contact cannot hold) is a warning with only the error and its code, never the number
--      (deploy logs are public), and stays for the parity check, so the migration's loop ends
--      once a batch makes no progress instead of stopping on that number.
--   3. crm_contacts_record_follow: AFTER INSERT or a phone change on leads and guardian_phones
--      (a guardian's main number is mirrored into guardian_phones, migration 20261029000973),
--      and on guardian_phones also a change of guardian or student (a student's own number
--      follows them to another family). A failure never aborts the lead or family write: it is
--      a warning, and the parity check finds the gap, as the phase 1 trigger does. The
--      guardian_phones trigger is created first: booking and family linking lock in that order.
-- The backfill itself runs in migration 20261229000135, in its own transaction, so creating
-- these triggers never waits on it. Nothing is sent and no lead, student or family is made.
-- Re-runnable.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists leads_crm_contact on public.leads;
--   drop trigger if exists guardian_phones_crm_contact on public.guardian_phones;
--   drop function if exists public.crm_contacts_record_follow(),
--     public.crm_contacts_backfill(int), public.crm_contact_chat_ensure(text, uuid);
--   The rows the backfill made stay (contacts and identities). Its message-less chat rows are
--   deleted after the code rollback, so no empty closed chat is left behind:
--     delete from public.conversations c where c.status = 'closed' and c.closed_at is null
--       and not exists (select 1 from public.messages m where m.conversation_id = c.id)
--       and not exists (select 1 from public.conversation_notes n where n.conversation_id = c.id);

set local lock_timeout = '5s';

create or replace function public.crm_contact_chat_ensure(p_phone text, p_assignee uuid)
returns uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_contact uuid;
  v_id uuid;
begin
  if p_phone is null then
    return null;
  end if;
  perform pg_advisory_xact_lock(850, hashtext(p_phone));
  v_contact := public.crm_contact_ensure(p_phone);
  insert into public.conversations (channel, external_id, contact_id, status, assignee_id,
    assigned_at)
  values ('whatsapp', p_phone, v_contact, 'closed', p_assignee,
    case when p_assignee is not null then now() end)
  on conflict (channel, external_id) do nothing
  returning id into v_id;
  if v_id is null then
    update public.conversations c set contact_id = v_contact
    where c.channel = 'whatsapp' and c.external_id = p_phone and v_contact is not null
      and c.contact_id is distinct from v_contact;
    select c.id into v_id from public.conversations c
    where c.channel = 'whatsapp' and c.external_id = p_phone;
  end if;
  return v_id;
end $$;

-- leads_phone (unique on leads) and guardian_phones' primary key serve the anti-join on the
-- identities' unique key.
create or replace function public.crm_contacts_backfill(p_batch int) returns int
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_phones text[];
  v_phone text;
  v_done int := 0;
begin
  select array_agg(p.phone order by p.phone) into v_phones from (
    select x.phone from (
      select l.phone_e164::text as phone from public.leads l
      union
      select gp.phone_e164::text from public.guardian_phones gp
    ) x
    where not exists (select 1 from public.contact_identities i
      where i.channel = 'whatsapp' and i.external_id = x.phone)
    order by 1
    limit least(greatest(coalesce(p_batch, 200), 1), 1000)
  ) p;
  if v_phones is null then
    return 0;
  end if;
  foreach v_phone in array v_phones loop
    begin
      perform public.crm_contact_chat_ensure(v_phone, null);
      v_done := v_done + 1;
    exception when others then
      raise warning 'crm_contacts_backfill: a number was left without a contact: % (%)',
        sqlerrm, sqlstate;
    end;
  end loop;
  return v_done;
end $$;

create or replace function public.crm_contacts_record_follow() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.phone_e164 is not distinct from old.phone_e164
    and to_jsonb(new) -> 'guardian_id' is not distinct from to_jsonb(old) -> 'guardian_id' then
    return null;
  end if;
  perform public.crm_contact_chat_ensure(new.phone_e164::text, null);
  return null;
exception when others then
  raise warning 'crm_contacts_record_follow %: % (%)', tg_table_name, sqlerrm, sqlstate;
  return null;
end $$;

revoke all on function public.crm_contact_chat_ensure(text, uuid) from public, anon, authenticated;
revoke all on function public.crm_contacts_backfill(int) from public, anon, authenticated;
revoke all on function public.crm_contacts_record_follow() from public, anon, authenticated;
grant execute on function public.crm_contact_chat_ensure(text, uuid) to service_role;
grant execute on function public.crm_contacts_backfill(int) to service_role;

drop trigger if exists guardian_phones_crm_contact on public.guardian_phones;
create trigger guardian_phones_crm_contact
  after insert or update of phone_e164, guardian_id, student_id on public.guardian_phones
  for each row execute function public.crm_contacts_record_follow();
drop trigger if exists leads_crm_contact on public.leads;
create trigger leads_crm_contact after insert or update of phone_e164 on public.leads
  for each row execute function public.crm_contacts_record_follow();
