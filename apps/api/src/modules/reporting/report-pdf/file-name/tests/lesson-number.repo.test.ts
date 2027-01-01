import { COUNTS_FOR_MONEY } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  packageNOf,
  seriesNumberOf,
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

describe('seriesNumberOf: the number of a lesson inside its group course', () => {
  const lesson = { id: 'l1', series_id: 'g1' };

  it('reads the one lesson of the one series', async () => {
    const { db, calls } = fakeDb({ v_series_lessons: [{ data: { n: 3 } }] });
    expect(await seriesNumberOf(db, lesson)).toBe(3);
    const match = calls.find((c) => c.method === 'match')?.args;
    expect(match).toEqual([{ lesson_id: 'l1', series_id: 'g1' }]);
  });

  it('no row (cancelled or moved) or no series: null', async () => {
    const { db: empty } = fakeDb({ v_series_lessons: [{ data: null }] });
    expect(await seriesNumberOf(empty, lesson)).toBeNull();
    const none = fakeDb({});
    expect(await seriesNumberOf(none.db, { id: 'l1', series_id: null })).toBeNull();
    expect(none.trips).toEqual([]);
  });

  it('a read error throws', async () => {
    const { db } = fakeDb({ v_series_lessons: [{ error: PG_ERRORS.other }] });
    await expect(seriesNumberOf(db, lesson)).rejects.toThrow();
  });
});
