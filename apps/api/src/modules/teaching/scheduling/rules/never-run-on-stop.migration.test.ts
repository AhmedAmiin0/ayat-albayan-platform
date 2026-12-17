import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; CI's e2e job applies it to a real stack.
const read = (name: string): string => readFileSync(migrationPath(name), 'utf8');
const sql = read('20261219000400_never_run_rules_on_stop.sql');
const OLD = 'greatest(r.starts_on, least(';
const NEW = 'greatest(r.starts_on - 1, least(';
const LATEST: [name: string, file: string][] = [
  ['stop_course', '20261106000100_stop_owed_amount.sql'],
  ['cancel_unused_package', '20261130000100_package_cancel_follow_up.sql'],
];

/** The function from its create to its grant, as the file writes it. */
const fn = (text: string, name: string): string => {
  const grant = `grant execute on function public.${name}(jsonb) to service_role;`;
  const from = text.indexOf(`create or replace function public.${name}(p jsonb)`);
  return text.slice(from, text.indexOf(grant, from) + grant.length);
};
const flat = (text: string): string =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .replace(/\s+/g, ' ')
    .trim();

describe('migration 20261219000400: a rule that never ran ends before it on stop and cancel', () => {
  it.each(LATEST)('%s is its latest body (%s) with only the floor at starts_on - 1', (name, file) => {
    const before = fn(read(file), name);
    expect(before.split(OLD)).toHaveLength(2);
    expect(fn(sql, name)).toBe(before.replace(OLD, NEW));
  });

  it('adds nothing else: a lock timeout, no backfill', () => {
    const rest = LATEST.reduce((text, [name]) => text.replace(fn(text, name), ''), sql);
    expect(flat(rest)).toBe("set local lock_timeout = '5s';");
  });

  it('says how to roll back: both previous bodies in one transaction', () => {
    expect(sql).toMatch(/MANUAL ROLLBACK[\s\S]+begin;[\s\S]+20261106000100[\s\S]+20261130000100[\s\S]+commit;/);
  });
});
