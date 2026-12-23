-- Removing a recorded payment may not leave its package with more refunded than paid: the net
-- (payments − refunds) without the removed payment may not go below 0 (P0001
-- payment_covers_refund; the refund is lowered or removed first). The check and the removal run
-- in one transaction, under the lock order of payment_amount_set (20261105001000): the package
-- row first, then the payment row, so an amount edit and a removal on one package wait on each
-- other. Removing a refund only raises the net and is never refused. Unknown id → P0001
-- payment_not_found. Service role only: the API checks the permission and the cancelled package
-- first, and writes the audit row. Adds a function only; no table, column or row changes.
-- SQL test plan (local DB, begin … rollback): package with a 100 payment and a 60 refund →
--   payment_remove(payment) → payment_covers_refund; payment_remove(refund) → true, then
--   payment_remove(payment) → true; payment_remove(unknown id) → payment_not_found.
-- Rollback (after the code rollback): drop function public.payment_remove(uuid).
set local lock_timeout = '5s';

create or replace function public.payment_remove(p_payment uuid)
  returns boolean
  language plpgsql security definer set search_path = '' as $$
declare
  v_sub uuid;
  v_kind public.payment_kind;
  v_net numeric;
begin
  select p.subscription_id into v_sub from public.payments p where p.id = p_payment;
  if not found then
    raise exception 'payment_not_found' using errcode = 'P0001';
  end if;
  perform 1 from public.subscriptions s where s.id = v_sub for update;
  select p.kind into v_kind from public.payments p where p.id = p_payment for update;
  if not found then
    raise exception 'payment_not_found' using errcode = 'P0001';
  end if;
  select coalesce(sum(case when p.kind = 'refund' then -p.amount else p.amount end), 0)
    into v_net from public.payments p
   where p.subscription_id = v_sub and p.id <> p_payment;
  if v_kind = 'payment' and v_net < 0 then
    raise exception 'payment_covers_refund' using errcode = 'P0001';
  end if;
  delete from public.payments where id = p_payment;
  return true;
end $$;
revoke execute on function public.payment_remove(uuid) from public, anon, authenticated;
grant execute on function public.payment_remove(uuid) to service_role;
