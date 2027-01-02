import { HR_SWITCH_KEY } from '@ab/settings';
import { CANCEL_STATUS, CLOSED_LESSON_STATUSES } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { staffMigration } from '@/modules/people/staff/tests/staff-migrations.test-util';

// Read as text; e2e/tests/teaching/stand-in-scope*.sql.spec.ts run it.

const { raw, flat } = staffMigration('stand_in_scope');
const bodyOf = (sql: string, fn: string): string => {
  const start = sql.indexOf(`function public.${fn}(`);
  return sql.slice(start, sql.indexOf('$$;', start));
};
const before = {
  teacher_student_ids: staffMigration('seat_teacher_scope').flat,
  teacher_thread_phones: staffMigration('student_statuses_defaults').flat,
};
const CLOSED = CLOSED_LESSON_STATUSES.map((status) => `'${status}'`).join(', ');
const TEACHER = 'update public.students set teacher_id = ';
const FUNCTIONS = ['hr_leave_lessons_on', 'teacher_student_ids', 'teacher_thread_phones'];
/** Everything the part adds, so what is left is the body before it. */
const ADDED = / and \( ?not \(select public\.hr_leave_lessons_on\(\)\).+?(?= union| $)/;

describe('who a teacher’s students are while the leave lessons part is on (docs/83-hr.md §5.10)', () => {
  it('is marked, waits at most five seconds and names the two bodies to go back to', () => {
    expect(raw.startsWith('-- module: hr\n')).toBe(true);
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(raw).toMatch(/teacher_student_ids of\n--\s+20261229000820 /);
    expect(raw).not.toContain('20261001000165');
    expect(raw).toContain('20261015000441');
    expect(raw).toContain('20261230000110');
    expect(flat).toContain("set local lock_timeout = '5s';");
  });

  it('reads the switch of the part, and a missing row is off', () => {
    const on = bodyOf(flat, 'hr_leave_lessons_on');
    expect(on).toContain(`s.key = '${HR_SWITCH_KEY.leave_lessons}'`);
    expect(on).toMatch(/coalesce\(.+, false\)/);
  });

  it.each(['teacher_student_ids', 'teacher_thread_phones'] as const)(
    '%s without the added line is the body of today, word for word',
    (fn) => {
      const now = bodyOf(flat, fn);
      expect(now).toMatch(ADDED);
      expect(now.replace(ADDED, '')).toBe(bodyOf(before[fn], fn));
    },
  );

  it('a student added to a stand-in lesson gets the regular teacher, all else word for word', () => {
    const now = bodyOf(flat, 'change_lesson_students');
    const own = `${TEACHER}coalesce(l.stand_in_for, l.teacher_id) where`;
    expect(now).toContain(own);
    expect(now.replace(own, `${TEACHER}l.teacher_id where`)).toBe(
      bodyOf(staffMigration('change_lesson_students').flat, 'change_lesson_students'),
    );
  });

  it('a lesson that is closed gives nobody a student', () => {
    for (const fn of ['teacher_student_ids', 'teacher_thread_phones'])
      expect(bodyOf(flat, fn)).toContain(`l.status not in (${CLOSED})`);
  });

  it('a stand-in lesson counts until three days after it, not once the family cancelled', () => {
    const family = CANCEL_STATUS.student;
    expect(bodyOf(flat, 'teacher_student_ids')).toContain(
      `(l.stand_in_for is null or (l.status <> '${family}' and l.ends_at >= now() - interval '3 days'))`,
    );
  });

  it('a lesson of a group counts neither for the students nor for the phones', () => {
    for (const fn of ['teacher_student_ids', 'teacher_thread_phones']) {
      const body = bodyOf(flat, fn);
      expect(body).toContain('left join public.schedule_rules r on r.id = l.rule_id');
      expect(body).toContain("and coalesce(r.counted_on, 'package') = 'package'");
    }
  });

  it('a stand-in lesson never counts for the phones', () => {
    expect(bodyOf(flat, 'teacher_thread_phones')).toContain('and l.stand_in_for is null');
  });

  it.each(FUNCTIONS)('%s pins its search path and stays with the service role', (fn) => {
    expect(bodyOf(flat, fn)).toContain("security definer set search_path = ''");
    expect(flat).toMatch(
      new RegExp(
        `revoke execute on function public\\.${fn}\\([^;]* from public, anon, authenticated;`,
      ),
    );
    expect(flat).toMatch(
      new RegExp(`grant execute on function public\\.${fn}\\([^;]* to service_role;`),
    );
  });
});
