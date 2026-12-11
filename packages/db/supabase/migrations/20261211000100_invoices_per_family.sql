-- Group lessons of several families (R-STU-04, R-PAY-03): each family pays for its own child, so
-- a package booking keeps one receipt per family. create_booking still stores the first family's
-- receipt with guardian_id null; the API adds one row per other family with its guardian_id.

alter table public.invoices
  add column guardian_id uuid references public.guardians (id) on delete set null;

alter table public.invoices drop constraint invoices_client_request_id_key;
create unique index invoices_request_family_key
  on public.invoices (client_request_id, guardian_id) nulls not distinct;
create index invoices_guardian_idx on public.invoices (guardian_id)
  where guardian_id is not null;
