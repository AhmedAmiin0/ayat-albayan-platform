-- Sending on, step 2 of 2 (docs/backups.md): lets the worker start its background jobs. The
-- messages and events that waited in the copy stay held in restore_ops.sending_before.
delete from public.worker_lease where holder = '00000000-0000-0000-0000-000000000000';
