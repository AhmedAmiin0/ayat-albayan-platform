-- Deals follow an emptied contact (docs/77-crm-pipeline-plan «Custom pipelines and deals»). The
-- two phase 3 functions that empty a contact, replaced with the same signatures and return types,
-- every earlier line kept (contact-deals.migration.test.ts):
--   1. crm_contacts_merge (newest body 20261229000165): after both contacts are locked, the
--      merged contact's deals move to the kept one, and its snapshot lists their ids under
--      'deals'. The phone locks and the row locks come first, unchanged.
--   2. crm_contact_absorb (newest body 20261229000120): after emptied_at is set, inside its one
--      exception block, the old contact's deals move to the new one. No contact_merges row:
--      crm_contact_ensure would later auto-merge a contact that has one.
-- So no deal is left on an emptied contact, where it would vanish from the board. A deal created
-- meanwhile locks the live contact for share (crm_deal_create, migration 150): it waits for these,
-- or these wait for it and move it too. crm_contact_ensure is unchanged. Service role only.
-- Idempotent.
--
-- Both functions act for everybody, whatever crm_pipeline_enabled says: the only change is the
-- deals lines (the spec crm-deals-contacts-same.sql.spec.ts runs both bodies on one world).
--
-- MANUAL ROLLBACK (after the code rollback), in this order, since these bodies name public.deals:
--   1. the old bodies first: run again the whole `create or replace function
--      public.crm_contacts_merge` from 20261229000165_contact_merge.sql and the whole
--      `create or replace function public.crm_contact_absorb` from
--      20261229000120_contact_ensure.sql, each with its revoke and grant lines;
--   2. then the rollbacks of 160, 150 and 140 (functions), and last the tables of 130.
-- Deals already moved stay with their new contact until step 2 drops them.

set local lock_timeout = '5s';

create or replace function public.crm_contacts_merge(p_kept uuid, p_merged uuid, p_by uuid)
returns text
  language plpgsql volatile security definer set search_path = '' as $$
declare
  k public.contacts%rowtype;
  m public.contacts%rowtype;
  v_locked int;
  v_phone text;
begin
  if p_kept = p_merged then
    return 'same';
  end if;
  for v_phone in
    select d.x from (
      select distinct i.external_id as x from public.contact_identities i
      where i.contact_id in (p_kept, p_merged) and i.channel = 'whatsapp'
    ) d
    order by hashtext(d.x), d.x
  loop
    perform pg_advisory_xact_lock(850, hashtext(v_phone));
  end loop;
  select count(*) into v_locked from (
    select c.id from public.contacts c
    where c.id in (p_kept, p_merged) and c.emptied_at is null
    order by c.id for update
  ) l;
  if v_locked < 2 then
    return 'not_found';
  end if;
  select * into k from public.contacts c where c.id = p_kept;
  select * into m from public.contacts c where c.id = p_merged;
  if k.guardian_id is not null and m.guardian_id is not null then
    return 'two_guardians';
  end if;
  if k.teacher_id is not null and m.teacher_id is not null then
    return 'two_teachers';
  end if;
  insert into public.contact_merges (kept_id, merged_id, merged_lead_id, merged_by, snapshot)
  values (p_kept, p_merged, m.lead_id, p_by, jsonb_build_object(
    'contact', to_jsonb(m) - 'search_text',
    'deals', coalesce((select jsonb_agg(d.id order by d.id) from public.deals d
      where d.contact_id = p_merged), '[]'),
    'tags', coalesce((select jsonb_agg(t.tag_id) from public.contact_tags t
      where t.contact_id = p_merged), '[]'),
    'values', coalesce((select jsonb_object_agg(v.field_id, v.value)
      from public.contact_field_values v where v.contact_id = p_merged), '{}'),
    'handles', coalesce((select jsonb_agg(jsonb_build_object('channel', h.channel,
      'handle', h.handle)) from public.contact_handles h where h.contact_id = p_merged), '[]'),
    'identities', coalesce((select jsonb_agg(jsonb_build_object('channel', i.channel,
      'external_id', i.external_id)) from public.contact_identities i
      where i.contact_id = p_merged), '[]')));
  update public.contact_identities i set contact_id = p_kept where i.contact_id = p_merged;
  update public.conversations c set contact_id = p_kept where c.contact_id = p_merged;
  insert into public.contact_tags (contact_id, tag_id, added_by, added_at)
    select p_kept, t.tag_id, t.added_by, t.added_at from public.contact_tags t
    where t.contact_id = p_merged
    on conflict (contact_id, tag_id) do nothing;
  insert into public.contact_field_values (contact_id, field_id, value, updated_by, updated_at)
    select p_kept, v.field_id, v.value, v.updated_by, v.updated_at
    from public.contact_field_values v where v.contact_id = p_merged
    on conflict (contact_id, field_id) do nothing;
  update public.contact_handles h set contact_id = p_kept where h.contact_id = p_merged;
  update public.contact_import_rows r set contact_id = p_kept where r.contact_id = p_merged;
  update public.deals d set contact_id = p_kept where d.contact_id = p_merged;
  update public.contact_merges x set kept_id = p_kept
    where x.kept_id = p_merged and x.merged_id <> p_merged;
  update public.contacts c set lead_id = null, guardian_id = null, teacher_id = null
    where c.id = p_merged;
  update public.contacts c set
    guardian_id = coalesce(c.guardian_id, m.guardian_id),
    teacher_id = coalesce(c.teacher_id, m.teacher_id),
    lead_id = coalesce(c.lead_id, m.lead_id)
    where c.id = p_kept;
  update public.contacts c set display_name = coalesce(public.crm_contacts_official_name(c.id),
      c.display_name, m.display_name)
    where c.id = p_kept;
  delete from public.contacts c where c.id = p_merged;
  perform public.crm_contacts_tell('contact.merged', jsonb_build_object(
    'contact_id', p_kept, 'merged_id', p_merged, 'by_id', p_by), null);
  return 'merged';
end $$;

create or replace function public.crm_contact_absorb(p_old uuid, p_new uuid) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_old is null or p_new is null or p_old = p_new
    or exists (select 1 from public.contact_identities i where i.contact_id = p_old)
    or exists (select 1 from public.contacts c where c.id = p_old
      and (c.lead_id is not null or c.guardian_id is not null or c.teacher_id is not null)) then
    return false;
  end if;
  update public.contact_tags t set contact_id = p_new
    where t.contact_id = p_old
      and not exists (select 1 from public.contact_tags n
        where n.contact_id = p_new and n.tag_id = t.tag_id);
  update public.contact_field_values v set contact_id = p_new
    where v.contact_id = p_old
      and not exists (select 1 from public.contact_field_values n
        where n.contact_id = p_new and n.field_id = v.field_id);
  update public.contact_handles h set contact_id = p_new where h.contact_id = p_old;
  update public.conversations c set contact_id = p_new where c.contact_id = p_old;
  update public.contact_merges m set kept_id = p_new where m.kept_id = p_old;
  update public.contact_import_rows r set contact_id = p_new where r.contact_id = p_old;
  update public.contacts c set emptied_at = now() where c.id = p_old and c.emptied_at is null;
  update public.deals d set contact_id = p_new where d.contact_id = p_old;
  perform public.crm_contacts_tell('contact.updated',
    jsonb_build_object('contact_id', p_new), null);
  return true;
exception when others then
  raise warning 'crm_contact_absorb % into %: % (%)', p_old, p_new, sqlerrm, sqlstate;
  return false;
end $$;

revoke all on function public.crm_contacts_merge(uuid, uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.crm_contact_absorb(uuid, uuid) from public, anon, authenticated;
grant execute on function public.crm_contacts_merge(uuid, uuid, uuid) to service_role;

-- The deals call functions the gateway does not know yet, so it reads them again.
notify pgrst, 'reload schema';
