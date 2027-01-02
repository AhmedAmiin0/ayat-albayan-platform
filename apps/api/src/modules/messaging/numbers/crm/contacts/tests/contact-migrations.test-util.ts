/** The phase 3 migrations (docs/77-crm-contacts-plan Task 2), in order. */
export const CONTACT_MIGRATIONS = [
  '20261229000100_contact_tables.sql',
  '20261229000110_contact_imports.sql',
  '20261229000120_contact_ensure.sql',
  '20261229000130_contact_backfill.sql',
  '20261229000135_contact_backfill_run.sql',
  '20261229000140_contact_status_follow.sql',
  '20261229000150_contact_page.sql',
  '20261229000160_contact_writes.sql',
  '20261229000162_contact_name_follow.sql',
  '20261229000165_contact_merge.sql',
  '20261229000170_contact_import_apply.sql',
  '20261229000180_contact_parity.sql',
] as const;
