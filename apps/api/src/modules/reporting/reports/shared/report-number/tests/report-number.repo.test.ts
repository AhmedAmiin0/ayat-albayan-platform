import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReportNumberRepo } from '@/modules/reporting/reports/shared/report-number';

const LESSON = { id: 'l1', starts_at: '2026-11-25T10:00:00Z' };
const HEAD_COUNT = ['lesson_id', { count: 'exact', head: true }];
const SUB = {
  id: 'p1',
  student_id: 's1',
  lessons_total: 8,
  lessons_used_before: 0,
  lessons_used_at_stop: null,
  starts_on: '2026-11-01',
  created_at: '2026-11-01T00:00:00Z',
};

describe('ReportNumberRepo.lessonNumbers counts earlier lessons, never reads them', () => {
  it('asks a head count per student without a sequence and adds one', async () => {
    const { db, trips, calls } = fakeDb({
      subscriptions: [{ data: [] }],
      v_package_lessons: [{ data: [] }],
      v_lesson_sequence: [{ data: [{ student_id: 's1', seq: 7 }] }, { count: 2 }, { count: 0 }],
    });
    const out = await new ReportNumberRepo(db).lessonNumbers(LESSON, ['s1', 's2', 's3']);
    expect(out).toEqual(
      new Map([
        ['s1', 7],
        ['s2', 3],
        ['s3', 1],
      ]),
    );
    expect(trips.filter((t) => t === 'v_lesson_sequence')).toHaveLength(3);
    const selects = calls.filter((c) => c.method === 'select').map((c) => c.args);
    expect(selects.filter((a) => a[1] !== undefined)).toEqual([HEAD_COUNT, HEAD_COUNT]);
    expect(calls.filter((c) => c.method === 'range')).toEqual([]);
  });

  it('makes no count when every student has a number', async () => {
    const { db, trips } = fakeDb({
      subscriptions: [{ data: [] }],
      v_package_lessons: [{ data: [] }],
      v_lesson_sequence: [{ data: [{ student_id: 's1', seq: 2 }] }],
    });
    const out = await new ReportNumberRepo(db).lessonNumbers(LESSON, ['s1']);
    expect(out).toEqual(new Map([['s1', 2]]));
    expect(trips).toEqual(['subscriptions', 'v_lesson_sequence']);
  });

  it('numbers a student with a package inside it, as the PDF does', async () => {
    const { db } = fakeDb({
      subscriptions: [{ data: [SUB] }],
      v_package_lessons: [{ data: [{ student_id: 's1', n: 4 }] }],
      v_lesson_sequence: [{ data: [{ student_id: 's1', seq: 3 }] }],
    });
    const out = await new ReportNumberRepo(db).lessonNumbers(LESSON, ['s1']);
    expect(out.get('s1')).toBe(4);
  });

  it('counts earlier package lessons for a lesson not counted yet', async () => {
    const { db, calls } = fakeDb({
      subscriptions: [{ data: [SUB] }],
      v_package_lessons: [{ data: [] }, { count: 3 }],
      v_lesson_sequence: [{ data: [{ student_id: 's1', seq: 1 }] }],
    });
    const out = await new ReportNumberRepo(db).lessonNumbers(LESSON, ['s1']);
    expect(out.get('s1')).toBe(4);
    const earlier = calls.filter((c) => c.table === 'v_package_lessons' && c.method === 'lt');
    expect(earlier.map((c) => c.args)).toEqual([['starts_at', LESSON.starts_at]]);
  });

  it('reads nothing for a lesson without students', async () => {
    const { db, trips } = fakeDb({});
    expect(await new ReportNumberRepo(db).lessonNumbers(LESSON, [])).toEqual(new Map());
    expect(trips).toEqual([]);
  });

  it('a lesson of a group course: its number in the series, the same for every child', async () => {
    const rule = { counted_on: 'seat', series_id: 'g1' };
    const f = fakeDb({ v_series_lessons: [{ data: { n: 3 } }] });
    const out = await new ReportNumberRepo(f.db).lessonNumbers({ ...LESSON, rule }, ['s1', 's2']);
    expect(out).toEqual(
      new Map([
        ['s1', 3],
        ['s2', 3],
      ]),
    );
    expect(f.trips).toEqual(['v_series_lessons']);
  });
});
