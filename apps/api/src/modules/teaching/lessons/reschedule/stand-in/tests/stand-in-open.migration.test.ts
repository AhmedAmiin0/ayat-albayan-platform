import { LEAVE_ANSWER_MAX_AGE_MS, OPEN_LESSON_STATUSES } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { staffMigration } from '@/modules/people/staff/tests/staff-migrations.test-util';

// Read as text; e2e/tests/teaching/stand-in-open.sql.spec.ts runs it.

const { raw, flat } = staffMigration('stand_in_open');
const FUNCTIONS = [
  'lessons_undecided_in_leave',
  'lesson_at_same_hour',
  'lessons_before_at_same_hour',
];
const bodyOf = (sql: string, fn: string): string => {
  const start = sql.indexOf(`function public.${fn}(`);
  return sql.slice(start, sql.indexOf('$$;', start));
};

const cover = staffMigration('leaves_with_open_lessons').flat;
const list = bodyOf(cover, 'leaves_with_open_lessons');
const keep = bodyOf(cover, 'keep_lesson_in_leave');
const undecided = bodyOf(flat, 'lessons_undecided_in_leave');

describe('what a leave leaves open, and where an old link leads (docs/83-hr.md §5.7, §5.8)', () => {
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

  it('a lesson is open, somebody’s and in a leave by the words of the cover list', () => {
    const open = `l.status in (${OPEN_LESSON_STATUSES.map((s) => `'${s}'`).join(', ')})`;
    const shared = [
      open,
      'l.starts_at < o.ends_at and l.ends_at > o.starts_at',
      'exists (select 1 from public.lesson_students ls where ls.lesson_id = l.id)',
    ];
    for (const words of shared) {
      expect(undecided).toContain(words);
      expect(list).toContain(words);
    }
  });

  it('an answer counts for the hour and the days it was given for, in all three', () => {
    const answered =
      "a.action = 'kept_in_leave' and a.at >= o.created_at" +
      " and (a.after ->> 'lesson_starts_at')::timestamptz = l.starts_at" +
      " and (a.after ->> 'leave_starts_at')::timestamptz <= greatest(o.starts_at, l.starts_at)" +
      " and (a.after ->> 'leave_ends_at')::timestamptz >= least(o.ends_at, l.ends_at)";
    for (const body of [undecided, list, keep]) expect(body).toContain(answered);
    const given =
      "'lesson_starts_at', l.starts_at, 'leave_starts_at', o.starts_at, 'leave_ends_at', o.ends_at";
    expect(keep).toContain(given);
  });

  it('a sent report decides the lesson, in all three', () => {
    const sent =
      'exists (select 1 from public.lesson_reports sent' +
      " where sent.lesson_id = l.id and sent.status = 'submitted')";
    for (const body of [undecided, list]) expect(body).toContain(`and not ${sent}`);
    expect(keep).toContain(`or ${sent} then return 'closed'; end if;`);
  });

  it('the list waits as long for an answer as the job still settles one', () => {
    const days = LEAVE_ANSWER_MAX_AGE_MS / 86_400_000;
    expect(list).toContain(`l.ends_at >= now() - interval '${days} days'`);
    expect(list).toContain(`l.starts_at >= now() - interval '${days + 1} days'`);
    expect(list).toContain(`o.ends_at >= now() - interval '${days} days'`);
    expect(list).not.toContain('l.starts_at > now()');
  });

  it('follows a moved lesson only while the hour is the same, and always ends', () => {
    const next = bodyOf(flat, 'lesson_at_same_hour');
    expect(next).toContain("c.status = 'rescheduled'");
    expect(next).toContain('l.starts_at = c.starts_at');
    expect(next).toMatch(/c\.step < \d+/);
    const before = bodyOf(flat, 'lessons_before_at_same_hour');
    expect(before.match(/e\.starts_at = \w\.starts_at/g)).toHaveLength(2);
    expect(before).toMatch(/c\.step < \d+/);
    expect(before).toContain('l.time_edited_at is null');
    expect(before).toContain('c.hour_kept and c.time_edited_at is null');
  });
});
