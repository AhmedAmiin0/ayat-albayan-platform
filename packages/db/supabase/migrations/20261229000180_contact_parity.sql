-- crm_conversation_parity (migration 20261222000130) learns merges (docs/77-crm-contacts-plan
-- «Merging»). When two lead contacts merge, the kept contact keeps its own lead and the merged
-- lead's phone points at the kept contact: by the old rule that is an identity gap (the phone's
-- lead is held by no contact). Such an identity is not a gap when contact_merges records that
-- lead merged into the identity's contact. A real gap still counts: a lead held by another
-- contact, or a lead held by none with no recorded merge. A lead or family number with no
-- WhatsApp identity at all (the record trigger warned, or the backfill has not reached it) is a
-- gap too, once per distinct number. Same columns as before. Idempotent.
--
-- MANUAL ROLLBACK: create or replace function public.crm_conversation_parity() … with migration
--   20261222000130_crm_parity.sql's body, verbatim.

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
      where h.top_link is not null and h.holder is distinct from h.contact_id
        and not (h.holder is null and exists (select 1 from public.contact_merges x
          where x.kept_id = h.contact_id and x.merged_lead_id = h.top_link)))
    + (select count(*) from (
        select l.phone_e164::text as phone from public.leads l
        union
        select gp.phone_e164::text from public.guardian_phones gp
      ) x
      where not exists (select 1 from public.contact_identities i
        where i.channel = 'whatsapp' and i.external_id = x.phone))
$$;
revoke all on function public.crm_conversation_parity() from public, anon, authenticated;
grant execute on function public.crm_conversation_parity() to service_role;
