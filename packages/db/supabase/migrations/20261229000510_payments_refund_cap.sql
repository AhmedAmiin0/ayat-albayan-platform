-- A package is never refunded more than was paid for it, also when two refunds arrive together.
-- The API compares a refund with the net (payments − refunds) before it writes, but two requests
-- could both read the same net and both be written. Here the insert itself first locks the package
-- row, as payment_amount_set and payment_remove do, so refunds, amount edits and removals of one
-- package wait on each other; the net is then read by the next statement, which sees what the one
-- before committed. Over the net → P0001 refund_exceeds_paid.
-- FOR NO KEY UPDATE, not FOR UPDATE: it conflicts with itself and with their FOR UPDATE, but lets a
-- foreign-key check on the package through. A commission row written for the same student makes
-- that check while the refund waits for the student: with FOR UPDATE, a deadlock.
-- A form sent twice carries the same client_request_id: its second insert is let through to
-- payments_client_request_id_key, which the API answers with the refund already recorded.
-- The name sorts before payments_refuse_cancelled on purpose: triggers run in name order and that
-- one takes the package row FOR SHARE. After it, two refunds would each hold the shared lock while
-- waiting for the other's: a deadlock.
-- Adds a function and a trigger only; no table, column or row changes, and payments are untouched.
-- SQL test plan: e2e/tests/finance/refund-cap.sql.spec.ts (the cap, two sessions at once, a replay).
-- Rollback: drop trigger payments_refund_cap on public.payments;
--   drop function public.payments_refund_cap().
set local lock_timeout = '5s';

create or replace function public.payments_refund_cap() returns trigger
  language plpgsql set search_path = '' as $$
declare
  v_net numeric;
begin
  perform 1 from public.subscriptions s where s.id = new.subscription_id for no key update;
  if exists (select 1 from public.payments p where p.client_request_id = new.client_request_id) then
    return new;
  end if;
  select coalesce(sum(case when p.kind = 'refund' then -p.amount else p.amount end), 0)
    into v_net from public.payments p where p.subscription_id = new.subscription_id;
  if new.amount > v_net then
    raise exception 'refund_exceeds_paid' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.payments_refund_cap() from public, anon, authenticated;

create trigger payments_refund_cap before insert on public.payments
  for each row when (new.kind = 'refund') execute function public.payments_refund_cap();
