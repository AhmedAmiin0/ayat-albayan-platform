import type { Attendance, LessonStatus } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RenewalReadsRepo } from '@/modules/finance/stripe/renewals/store/renewal-reads.repo';
import { ago, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';

type Child = [guardian: string, attendance: Attendance | null];

/** The child «s1» on an ended lesson; its own attendance is not written yet. */
const seat = (status: LessonStatus, ...children: Child[]) => ({
  student_id: 's1',
  lesson: {
    status,
    everybody: children.map(([guardian_id, attendance]) => ({
      attendance,
      student: { guardian_id },
    })),
  },
});

function asked(...data: unknown[]) {
  const fake = fakeDb({ lesson_students: [{ data }] });
  const open = new RenewalReadsRepo(fake.db).openLessonStudents(['s1', 's2'], NOW);
  const all = (method: string) => fake.calls.filter((c) => c.method === method).map((c) => c.args);
  return { ...fake, open, all };
}

describe('openLessonStudents: who has an ended lesson that nobody spoke for yet', () => {
  it('asks once: lessons on a package of 30 days that count, without the child’s own word', async () => {
    const { open, trips, all } = asked();
    expect(await open).toEqual(new Set());
    expect(trips).toEqual(['lesson_students']);
    expect(all('in')).toEqual([['student_id', ['s1', 's2']]]);
    expect(all('is')).toEqual([['attendance', null]]);
    expect(all('eq')).toContainEqual(['chargeable', true]);
    expect(all('eq')).toContainEqual(['lesson.package_rule.counted_on', 'package']);
    const closed = '(cancelled_by_teacher,cancelled_by_admin,rescheduled)';
    expect(all('not')).toEqual([['lesson.status', 'in', closed]]);
    expect(all('gte')).toEqual([['lesson.starts_at', ago(30 * 24)]]);
    expect(all('lte')).toEqual([['lesson.ends_at', NOW.toISOString()]]);
    expect(all('order')).toEqual([['lesson_id'], ['student_id']]);
  });

  it.each([
    ['a lesson without an outcome', seat('confirmed', ['g1', null]), true],
    ['one that closed by itself', seat('completed', ['g1', null]), false],
    [
      'another family’s child was on time, and its report closed the lesson',
      seat('completed', ['g1', null], ['g2', 'on_time']),
      true,
    ],
    [
      'two families, and the lesson closed by itself without any report',
      seat('completed', ['g1', null], ['g2', null]),
      false,
    ],
    ['a brother was on time', seat('completed', ['g1', null], ['g1', 'on_time']), false],
  ])('%s', async (_name, row, isOpen) => {
    expect((await asked(row).open).has('s1')).toBe(isOpen);
  });

  it('a second open lesson behind the first page is read too', async () => {
    const page = Array.from({ length: 1000 }, () => seat('completed', ['g1', null]));
    const last = { ...seat('scheduled', ['g1', null]), student_id: 's2' };
    const { db } = fakeDb({ lesson_students: [{ data: page }, { data: [last] }] });
    const open = await new RenewalReadsRepo(db).openLessonStudents(['s1', 's2'], NOW);
    expect(open).toEqual(new Set(['s2']));
  });
});
