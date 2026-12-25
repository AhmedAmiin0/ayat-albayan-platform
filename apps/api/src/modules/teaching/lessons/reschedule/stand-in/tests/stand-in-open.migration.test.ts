import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { staffMigration } from '@/modules/people/staff/tests/staff-migrations.test-util';

// Read as text; e2e/tests/teaching/stand-in-open.sql.spec.ts runs it.

const { raw, flat } = staffMigration('stand_in_open');
const FUNCTIONS = ['lessons_undecided_in_leave', 'lesson_at_same_hour'];
const bodyOf = (sql: string, fn: string): string => {
  const start = sql.indexOf(`function public.${fn}(`);
  return sql.slice(start, sql.indexOf('$$;', start));
};

describe('what a leave leaves open, and where an old link leads (docs/81-hr.md §5.7, §5.8)', () => {
  it('is marked, waits at most five seconds and can be undone', () => {
    expect(raw.startsWith('-- module: hr\n')).toBe(true);
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(flat).toContain("set local lock_timeout = '5s';");
  });

  it.each(FUNCTIONS)('%s pins its search path and is the server’s alone', (fn) => {
    expect(bodyOf(flat, fn)).toContain("stable set search_path = ''");
    expect(flat).toMatch(
      new RegExp(`revoke execute on function public\\.${fn}\\([^;]* from public, anon, authent`),
    );
    expect(flat).toMatch(
      new RegExp(`grant execute on function public\\.${fn}\\([^;]* to service_role;`),
    );
  });

  it('a lesson is in a leave, and answered, by the words of the cover list', () => {
    const undecided = bodyOf(flat, 'lessons_undecided_in_leave');
    const list = bodyOf(
      staffMigration('leaves_with_open_lessons').flat,
      'leaves_with_open_lessons',
    );
    const open = `l.status in (${OPEN_LESSON_STATUSES.map((s) => `'${s}'`).join(', ')})`;
    const shared = [
      open,
      'l.starts_at < o.ends_at and l.ends_at > o.starts_at',
      "a.action = 'kept_in_leave' and a.at >= o.created_at",
    ];
    for (const words of shared) {
      expect(undecided).toContain(words);
      expect(list).toContain(words);
    }
  });

  it('follows a moved lesson only while the hour is the same, and always ends', () => {
    const next = bodyOf(flat, 'lesson_at_same_hour');
    expect(next).toContain("c.status = 'rescheduled'");
    expect(next).toContain('l.starts_at = c.starts_at');
    expect(next).toMatch(/c\.step < \d+/);
  });
});
