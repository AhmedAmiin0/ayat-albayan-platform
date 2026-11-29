-- A card link converted to SAR (the Stripe account cannot charge OMR) keeps what the family was quoted.
-- original_amount / original_currency: the agreed amount in the package's own currency (11 OMR for a
-- link that charges 107 SAR), so the message and the pay page can say "11 OMR, paid by card as its
-- equivalent 107 SAR". Null for a link charged in its own currency and for links made before this column;
-- those with a converted package are derived by the API from subscriptions.price_source, never guessed.
-- Additive, nullable, no default rewrite: a metadata-only ALTER with a short lock.
-- RLS / grants: unchanged (the API reads it with the service role, clients see it only through the view).
-- MANUAL ROLLBACK (after the code rollback): alter table public.payment_links drop column original_amount, drop column original_currency;
set local lock_timeout = '5s';

alter table public.payment_links
  add column if not exists original_amount numeric(12, 2) check (original_amount is null or original_amount > 0),
  add column if not exists original_currency text check (original_currency is null or original_currency ~ '^[A-Z]{3}$');
