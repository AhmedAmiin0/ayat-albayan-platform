-- The one WhatsApp address a job may write to for a contact (docs/77-crm-campaigns-plan, rule 4):
-- never a student's own number (guardian_phones.student_id set), whatever the contact's identities
-- say, since a child's chat is the family's but a message about the family goes to an adult.
--   * crm_contact_address(ids): per contact, the guardian's primary number with student_id null,
--     else that guardian's oldest such number, else the contact's oldest WhatsApp identity that is
--     not a student's number (a lead, a teacher), else null (no_number). One row per known
--     contact; an unknown id gives no row. One statement over the whole batch, no loop.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback; nothing older is replaced):
--   drop function if exists public.crm_contact_address(uuid[]);

set local lock_timeout = '5s';

create or replace function public.crm_contact_address(p_contact_ids uuid[])
  returns table (contact_id uuid, external_id text)
  language sql stable security definer set search_path = '' as $$
  select c.id,
    coalesce(
      (select gp.phone_e164::text from public.guardian_phones gp
        where gp.guardian_id = c.guardian_id and gp.student_id is null
        order by gp.is_primary desc, gp.created_at, gp.phone_e164
        limit 1),
      (select ci.external_id from public.contact_identities ci
        where ci.contact_id = c.id and ci.channel = 'whatsapp'
          and not exists (
            select 1 from public.guardian_phones s
            where s.phone_e164::text = ci.external_id and s.student_id is not null
          )
        order by ci.created_at, ci.external_id
        limit 1)
    )
  from public.contacts c
  where c.id = any (p_contact_ids)
$$;
revoke all on function public.crm_contact_address(uuid[]) from public, anon, authenticated;
grant execute on function public.crm_contact_address(uuid[]) to service_role;
