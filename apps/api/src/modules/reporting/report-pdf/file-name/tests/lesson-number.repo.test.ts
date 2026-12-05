import { COUNTS_FOR_MONEY } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  packageNOf,
  slotPackagesOf,
} from '@/modules/reporting/report-pdf/file-name/lesson-number.repo';

const pair = { lesson_id: 'l1', student_id: 's1' };

describe('packageNOf: v_package_lessons.n of a lesson and student', () => {
  it('the n of the pair', async () => {
    const { db, calls } = fakeDb({ v_package_lessons: [{ data: { n: 6 } }] });
    expect(await packageNOf(db, pair)).toBe(6);
    expect(calls.find((c) => c.method === 'match')?.args).toEqual([pair]);
  });

  it('no row: null', async () => {
    expect(await packageNOf(fakeDb({ v_package_lessons: [{ data: null }] }).db, pair)).toBeNull();
  });

  it('a read error throws', async () => {
    const { db } = fakeDb({ v_package_lessons: [{ error: PG_ERRORS.other }] });
    await expect(packageNOf(db, pair)).rejects.toThrow();
  });
});

describe('slotPackagesOf: the student packages that hold lesson slots', () => {
  it('every package but an unused cancel, mapped for packageSlot', async () => {
    const row = {
      id: 'p1',
      lessons_total: 8,
      lessons_used_before: 2,
      lessons_used_at_stop: null,
      starts_on: '2026-09-01',
      created_at: '2026-09-01T08:00:00Z',
    };
    const { db, calls } = fakeDb({ subscriptions: [{ data: [row] }] });
    expect(await slotPackagesOf(db, 's1')).toEqual([
      {
        id: 'p1',
        lessonsTotal: 8,
        lessonsUsedBefore: 2,
        lessonsUsedAtStop: null,
        startsOn: '2026-09-01',
        createdAt: '2026-09-01T08:00:00Z',
      },
    ]);
    expect(calls.find((c) => c.method === 'eq')?.args).toEqual(['student_id', 's1']);
    expect(calls.find((c) => c.method === 'or')?.args).toEqual([COUNTS_FOR_MONEY]);
  });

  it('a read error throws', async () => {
    const { db } = fakeDb({ subscriptions: [{ error: PG_ERRORS.other }] });
    await expect(slotPackagesOf(db, 's1')).rejects.toThrow();
  });
});
