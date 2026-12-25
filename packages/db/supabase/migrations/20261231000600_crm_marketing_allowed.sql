-- The stop list (20261231000100) asked inside a transaction: the SQL twin of the API's
-- MarketingAllowed (docs/77-crm-campaigns-plan, correction 1), so a writer that queues marketing
-- rows in one statement asks the same list the API asks.
--   * crm_marketing_allowed(channel, ids): false when ANY of the addresses has an open marketing
--     stop (ended_at null), and false for an empty or null list: no address is no consent.
--     A null entry inside the list is ignored. Reads the open-stop index only.
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback; nothing older is replaced):
--   drop function if exists public.crm_marketing_allowed(text, text[]);

set local lock_timeout = '5s';

create or replace function public.crm_marketing_allowed(p_channel text, p_external_ids text[])
  returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce(cardinality(p_external_ids), 0) > 0
    and not exists (
      select 1 from public.message_opt_outs o
      where o.channel = p_channel and o.external_id = any (p_external_ids)
        and o.topic = 'marketing' and o.ended_at is null
    )
$$;
revoke all on function public.crm_marketing_allowed(text, text[])
  from public, anon, authenticated;
grant execute on function public.crm_marketing_allowed(text, text[]) to service_role;
