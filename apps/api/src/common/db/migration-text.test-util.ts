import { readFileSync } from 'node:fs';
import { migrationPath } from './repo-paths.test-util';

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
