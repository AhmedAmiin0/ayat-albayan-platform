-- Lead counts per status for the inbox's status tabs (docs/65 UX-10).
-- Why: the status tabs on /admin/leads showed no counts, so an admin opened each tab to learn
-- how many leads it held.
-- What: lead_status_counts counts the leads of each status under the toolbar's filters (source,
-- assignee, search) and without the academy's own numbers, the rows GET /leads lists for that
-- status. The search matches as the list does: phone digits inside phone_e164, else the name
-- text inside name, case-insensitive; strpos keeps the term literal (no pattern characters).
-- Read only: no row of any table changes. leads_status_idx (status, last_inbound_at) serves it.
-- RLS / grants: security invoker; service role only (the leads controller checks leads.read).
-- SQL test plan (e2e/tests/sales/lead-status-counts.sql.spec.ts): counts per status, a source,
-- an assignee or nobody, a phone or name search, an excluded phone.
-- MANUAL ROLLBACK: drop function public.lead_status_counts(
--   public.lead_source, uuid, boolean, text, text, text[]);

create or replace function public.lead_status_counts(
  p_source public.lead_source default null,
  p_assignee uuid default null,
  p_unassigned boolean default false,
  p_phone text default null,
  p_name text default null,
  p_exclude text[] default null
) returns table (status public.lead_status, n bigint)
  language sql stable set search_path = '' as $$
  select l.status, count(*)
  from public.leads l
  where (p_source is null or l.source = p_source)
    and (p_assignee is null or l.assigned_to = p_assignee)
    and (not coalesce(p_unassigned, false) or l.assigned_to is null)
    and (p_phone is null or strpos(l.phone_e164, p_phone) > 0)
    and (p_name is null or strpos(lower(coalesce(l.name, '')), lower(p_name)) > 0)
    and not (l.phone_e164 = any (coalesce(p_exclude, '{}'::text[])))
  group by l.status
$$;

revoke execute on function public.lead_status_counts(
  public.lead_source, uuid, boolean, text, text, text[]
) from public, anon, authenticated;
grant execute on function public.lead_status_counts(
  public.lead_source, uuid, boolean, text, text, text[]
) to service_role;
