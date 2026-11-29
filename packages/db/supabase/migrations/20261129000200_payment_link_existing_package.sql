-- A card link for a package that already exists (AB-1092, 2026-11-29). Until now every link made its own
-- package, so an expired or cancelled link could safely cancel the package it carried (LinkPackages.release).
-- A link made for an existing package must never cancel it, so the link says whether it owns its package.
-- owns_package: true = the link created the package (the old behaviour, every existing row);
--               false = the link was made for a package that was already there.
-- Expand only: a not null column with a constant default (no table rewrite on Postgres 11+), a short lock.
-- RLS / grants: unchanged; the API (service role) is the only writer.
-- SQL test plan (e2e/tests/finance/payment-link-existing-package.sql.spec.ts): every old row reads true; a
-- link inserted for an existing package with owns_package = false keeps it.
-- MANUAL ROLLBACK (after the code rollback): alter table public.payment_links drop column owns_package;

set local lock_timeout = '5s';

alter table public.payment_links add column if not exists owns_package boolean not null default true;

comment on column public.payment_links.owns_package is
  'true: the link made its package, so releasing the link cancels it; false: made for an existing package.';
