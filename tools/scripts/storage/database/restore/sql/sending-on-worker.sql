-- Sending on, step 1 of 2 (docs/backups.md, step 12): lets the worker start its background jobs,
-- before the deploy, which waits for a worker and takes itself back without one. Everything stays
-- silent: each switch is still off, and what waited in the copy is still held.
delete from public.worker_lease where holder = '00000000-0000-0000-0000-000000000000';
