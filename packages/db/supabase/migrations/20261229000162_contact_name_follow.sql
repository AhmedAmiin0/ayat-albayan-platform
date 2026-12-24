-- The contact's name follows the official record (docs/77-crm-contacts-plan «Official records
-- win»). crm_contact_link names a contact only when a message or a phone change reaches it, so a
-- renamed lead, guardian or teacher who never writes would keep the old name (and search text)
-- for good. crm_contacts_name_follow: AFTER UPDATE OF the name on guardians and leads, and of
-- display_name_ar on teachers, each only when the value changed, created in booking order as
-- migration 20261229000130 does (guardians, leads, teachers). Every live contact linked to the
-- row takes crm_contacts_official_name (migration 20261229000160) where it differs, and
-- contact.updated is told. A failure never aborts the record write: it is a warning.
-- Contacts still never write to those tables. Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists guardians_crm_contact_name on public.guardians;
--   drop trigger if exists leads_crm_contact_name on public.leads;
--   drop trigger if exists teachers_crm_contact_name on public.teachers;
--   drop function if exists public.crm_contacts_name_follow();

set local lock_timeout = '5s';

create or replace function public.crm_contacts_name_follow() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  r record;
begin
  for r in
    update public.contacts c set display_name = public.crm_contacts_official_name(c.id)
      where c.emptied_at is null
        and ((tg_table_name = 'leads' and c.lead_id = new.id)
          or (tg_table_name = 'guardians' and c.guardian_id = new.id)
          or (tg_table_name = 'teachers' and c.teacher_id = new.id))
        and public.crm_contacts_official_name(c.id) is not null
        and c.display_name is distinct from public.crm_contacts_official_name(c.id)
      returning c.id
  loop
    perform public.crm_contacts_tell('contact.updated',
      jsonb_build_object('contact_id', r.id), null);
  end loop;
  return null;
exception when others then
  raise warning 'crm_contacts_name_follow %: % (%)', tg_table_name, sqlerrm, sqlstate;
  return null;
end $$;

revoke all on function public.crm_contacts_name_follow() from public, anon, authenticated;

drop trigger if exists guardians_crm_contact_name on public.guardians;
create trigger guardians_crm_contact_name after update of name on public.guardians
  for each row when (new.name is distinct from old.name)
  execute function public.crm_contacts_name_follow();
drop trigger if exists leads_crm_contact_name on public.leads;
create trigger leads_crm_contact_name after update of name on public.leads
  for each row when (new.name is distinct from old.name)
  execute function public.crm_contacts_name_follow();
drop trigger if exists teachers_crm_contact_name on public.teachers;
create trigger teachers_crm_contact_name after update of display_name_ar on public.teachers
  for each row when (new.display_name_ar is distinct from old.display_name_ar)
  execute function public.crm_contacts_name_follow();
