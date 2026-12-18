-- docs/77 §4: the existing chats get their conversations, contacts and identities, and every
-- existing message its conversation_id. New rows are already kept by migration 20261222000110.
--   1. One conversation per phone of thread_summaries, and per phone of a message still without a
--      conversation (a chat of reactions only has no summary), through crm_conversation_ensure:
--      contacts are grouped per person by the same precedence (guardian through guardian_phones,
--      then teacher, then lead), so a family's two numbers land on one contact.
--   2. messages.conversation_id, 500 phones per statement. The update must change nothing a reader
--      sees: the realtime broadcast (860), the summary refresh (921) and the sync stamp (1200) are
--      paused for it only, as migration 20261106001200 did. ALTER … DISABLE TRIGGER is
--      transactional: other sessions never see them off.
-- Re-runnable: phones already done are skipped, and step 2 touches only rows still null.
-- crm_conversation_parity() (migration 130) must read zero gaps afterwards.
--
-- MANUAL ROLLBACK (data only, after 130's rollback; the columns go with migration 100's):
--   update public.messages set conversation_id = null where conversation_id is not null;
--   delete from public.conversations; delete from public.contacts;

set local lock_timeout = '5s';

do $$
declare
  v_phones text[];
  v_done int := 0;
begin
  loop
    select array_agg(p.phone order by p.phone) into v_phones from (
      select s.phone_e164::text as phone from public.thread_summaries s
      where not exists (select 1 from public.conversations c
        where c.channel = 'whatsapp' and c.external_id = s.phone_e164::text)
      union
      select distinct m.phone_e164::text from public.messages m
      where m.conversation_id is null and not exists (select 1 from public.conversations c
        where c.channel = 'whatsapp' and c.external_id = m.phone_e164::text)
      order by 1 limit 500
    ) p;
    exit when v_phones is null;
    perform public.crm_conversation_ensure(x) from unnest(v_phones) x;
    v_done := v_done + cardinality(v_phones);
  end loop;
  raise notice 'crm backfill: % conversations made', v_done;
end $$;

do $$
declare
  v_rows int;
begin
  alter table public.messages disable trigger messages_inbox_live_update;
  alter table public.messages disable trigger thread_summaries_update;
  alter table public.messages disable trigger messages_set_updated_at;
  loop
    update public.messages m set conversation_id = c.id
    from public.conversations c
    where c.channel = 'whatsapp' and c.external_id = m.phone_e164::text
      and m.conversation_id is null
      and m.phone_e164 in (select distinct x.phone_e164 from public.messages x
        where x.conversation_id is null limit 500);
    get diagnostics v_rows = row_count;
    exit when v_rows = 0;
  end loop;
  alter table public.messages enable trigger messages_inbox_live_update;
  alter table public.messages enable trigger thread_summaries_update;
  alter table public.messages enable trigger messages_set_updated_at;
end $$;
