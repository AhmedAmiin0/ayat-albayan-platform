-- One expense per expense form (rule 8): the phone sends a client_request_id with POST /expenses
-- and re-sends it on every retry, so a save whose answer was lost returns the expense it already
-- recorded instead of a second one that inflates the month's totals. Nullable: installed apps
-- that send none, the recurring drafts job and every older row keep working. Expand only.
-- expenses is small; lock_timeout keeps the brief locks from queueing traffic.
set local lock_timeout = '5s';

alter table public.expenses add column if not exists client_request_id uuid;

create unique index if not exists expenses_client_request_id_key
  on public.expenses (client_request_id)
  where client_request_id is not null;
