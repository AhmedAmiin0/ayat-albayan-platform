import { readFileSync } from 'node:fs';
import { migrationPath } from '@/common/db/repo-paths.test-util';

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

interface MigrationText {
  raw: string;
  sql: string;
  flat: string;
}

/** A migration as text: raw, without comments, and with its whitespace folded. */
export function migration(name: string): MigrationText {
  const raw = readFileSync(migrationPath(name), 'utf8');
  const sql = raw.replace(/--.*$/gm, '');
  return { raw, sql, flat: sql.replace(/\s+/g, ' ') };
}

/** The body of one `create or replace function public.<name>(` up to its closing `$$;`. */
export function functionBody(sql: string, name: string): string {
  const start = sql.indexOf(`create or replace function public.${name}(`);
  if (start < 0) return '';
  const end = sql.indexOf('$$;', start);
  return sql.slice(start, end);
}
