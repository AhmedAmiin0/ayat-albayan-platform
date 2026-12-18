import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; CI's e2e job applies it to a real stack.
const read = (name: string): string => readFileSync(migrationPath(name), 'utf8');
const sql = read('20261219000300_rule_ended_before_start.sql');
const before = read('20261123000200_teacher_clash_lock.sql');
const flat = (text: string): string =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .replace(/\s+/g, ' ')
    .trim();

const HEAD = 'create or replace function public.apply_lesson_changes(p jsonb)';
const GRANT = 'grant execute on function public.apply_lesson_changes(jsonb) to service_role;';
/** The function from its create to its grant, as the file writes it. */
const fn = (text: string): string => {
  const from = text.indexOf(HEAD);
  return text.slice(from, text.indexOf(GRANT, from) + GRANT.length);
};

describe('migration 20261219000300: a rule ended before its first day holds no day', () => {
  it('only swaps the check for one that allows the day before starts_on: no backfill', () => {
    expect(flat(sql.replace(fn(sql), ''))).toBe(
      [
        "set local lock_timeout = '5s';",
        'alter table public.schedule_rules drop constraint if exists schedule_rules_check;',
        'alter table public.schedule_rules add constraint schedule_rules_check',
        'check (ends_on is null or ends_on >= starts_on - 1) not valid;',
        'alter table public.schedule_rules validate constraint schedule_rules_check;',
      ].join(' '),
    );
  });

  it('end_rule stores greatest(starts_on - 1, ends_on): a rule that never ran ends before it', () => {
    expect(flat(sql)).toContain('set ends_on = greatest(s.starts_on - 1, e.ends_on),');
    expect(flat(sql)).not.toContain('greatest(s.starts_on, e.ends_on)');
  });

  it('replaces the whole latest function: only that expression differs, grants kept', () => {
    const expected = fn(before).replace(
      'greatest(s.starts_on, e.ends_on)',
      'greatest(s.starts_on - 1, e.ends_on)',
    );
    expect(fn(sql)).toBe(expected);
    expect(fn(sql)).toContain("set search_path = ''");
    expect(fn(sql)).toContain('from public, anon, authenticated;');
  });

  it('says how to roll back', () => {
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
