-- docs/77 §4, §12: the parity check every later switch to conversations waits on. It must read
-- zero gaps on staging before production. One row of counts; the *_gaps columns must be 0.
--   summaries / conversations: the two totals side by side (a conversation outlives its last
--     message, so they may differ; the gap is a summary phone with no conversation).
--   summary_gaps: a thread_summaries phone with no WhatsApp conversation.
--   message_gaps: a message with no conversation_id.
--   wrong_conversation_gaps: a message whose conversation is not its phone's.
--   identity_gaps: a WhatsApp identity whose phone resolves (crm_phone_links: guardian through
--     guardian_phones, then teacher, then lead) to a record held by another contact, or by none.
-- Service role only: it reads every table whole. Idempotent.
--
-- MANUAL ROLLBACK: drop function if exists public.crm_conversation_parity();

set local lock_timeout = '5s';

create or replace function public.crm_conversation_parity()
returns table (
  summaries bigint,
  conversations bigint,
  summary_gaps bigint,
  message_gaps bigint,
  wrong_conversation_gaps bigint,
  identity_gaps bigint
)
  language sql stable security definer set search_path = '' as $$
  with resolved as (
    select i.contact_id, k.guardian_id, k.teacher_id, k.lead_id
    from public.contact_identities i
    cross join lateral public.crm_phone_links(i.external_id) k
    where i.channel = 'whatsapp'
  ), held as (
    select r.contact_id,
      coalesce(r.guardian_id, r.teacher_id, r.lead_id) as top_link,
      (select c.id from public.contacts c
        where (r.guardian_id is not null and c.guardian_id = r.guardian_id)
           or (r.guardian_id is null and r.teacher_id is not null and c.teacher_id = r.teacher_id)
           or (r.guardian_id is null and r.teacher_id is null and c.lead_id = r.lead_id)) as holder
    from resolved r
  )
  select
    (select count(*) from public.thread_summaries),
    (select count(*) from public.conversations),
    (select count(*) from public.thread_summaries s
      where not exists (select 1 from public.conversations c
        where c.channel = 'whatsapp' and c.external_id = s.phone_e164::text)),
    (select count(*) from public.messages m where m.conversation_id is null),
    (select count(*) from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where c.channel <> 'whatsapp' or c.external_id <> m.phone_e164::text),
    (select count(*) from held h
      where h.top_link is not null and h.holder is distinct from h.contact_id)
$$;
revoke all on function public.crm_conversation_parity() from public, anon, authenticated;
grant execute on function public.crm_conversation_parity() to service_role;
