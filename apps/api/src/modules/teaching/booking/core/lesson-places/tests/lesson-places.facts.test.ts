import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PlaceFactsRepo } from '@/modules/teaching/booking/core/lesson-places/lesson-places.facts.repo';

const NOW = new Date('2027-01-20T10:00:00Z');
const STARTS = '2027-01-10';
const pkg = (over: object = {}) => ({
  ...{ id: 's1', status: 'active', cancel_kind: null, starts_on: STARTS },
  ...over,
});

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => vi.useRealTimers());

describe('PlaceFactsRepo.packageOf', () => {
  const packageOf = (packages: object[], remaining = 3) => {
    const { db } = fakeDb({
      subscriptions: [{ data: packages }],
      v_subscription_balance: [{ data: { remaining, lessons_total: 8 } }],
    });
    return new PlaceFactsRepo(db).packageOf('student');
  };

  it.each(['active', 'unpaid'])('a package that is %s runs: its lessons left', async (status) => {
    const held = { lessons_left: 3, lessons_total: 8, starts_on: STARTS };
    expect(await packageOf([pkg({ status })])).toEqual(held);
  });

  it.each(['cancelled', 'expired', 'paused'])('one that is %s does not', async (status) => {
    expect(await packageOf([pkg({ status })])).toBeNull();
  });

  it('counts from the earliest package that was not a mistake', async () => {
    const stopped = pkg({
      id: 'a',
      status: 'cancelled',
      cancel_kind: 'stopped',
      starts_on: '2026-11-01',
    });
    const mistake = pkg({
      id: 'b',
      status: 'cancelled',
      cancel_kind: 'unused',
      starts_on: '2026-10-01',
    });
    expect((await packageOf([pkg(), stopped, mistake]))?.starts_on).toBe('2026-11-01');
    expect((await packageOf([pkg(), mistake]))?.starts_on).toBe(STARTS);
  });
});

describe('PlaceFactsRepo.booked', () => {
  const lesson = (id: string, starts_at: string, size = '8') => ({
    lesson: { id, starts_at, rule: { package: size } },
  });

  it('the open lessons ahead that will count, none before the first day, no trial', async () => {
    const t = fakeDb({
      lesson_students: [
        {
          data: [
            lesson('before', '2027-02-09T20:59:00Z'),
            // Already 10 February in Riyadh.
            lesson('first', '2027-02-09T21:00:00Z'),
            lesson('trial', '2027-02-12T10:00:00Z', 'trial'),
          ],
        },
      ],
    });
    const from = { day: '2027-02-10', tz: 'Asia/Riyadh' };
    const booked = await new PlaceFactsRepo(t.db).booked('student', from);
    expect(booked).toEqual([{ id: 'first', starts_at: '2027-02-09T21:00:00Z' }]);
    const asked = t.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(asked).toContainEqual(['chargeable', true]);
    expect(t.argsOf('lesson_students', 'gt')).toEqual(['lesson.ends_at', NOW.toISOString()]);
  });
});

describe('PlaceFactsRepo.withFiles', () => {
  const ask = ['l1', 'l2'];
  it('files the families see, and links or files shared to the lesson', async () => {
    const t = fakeDb({
      lesson_files: [{ data: [{ lesson_id: 'l1' }] }],
      lesson_resources: [{ data: [{ lesson_id: 'l2' }, { lesson_id: 'l1' }] }],
    });
    expect((await new PlaceFactsRepo(t.db).withFiles(ask)).sort()).toEqual(ask);
    expect(t.argsOf('lesson_files', 'eq')).toEqual(['visible_to_family', true]);
    expect(t.argsOf('lesson_resources', 'in')).toEqual(['lesson_id', ask]);
  });

  it('never a shared one that was deleted', async () => {
    const t = fakeDb({ lesson_files: [{ data: [] }], lesson_resources: [{ data: [] }] });
    expect(await new PlaceFactsRepo(t.db).withFiles(ask)).toEqual([]);
    expect(t.argsOf('lesson_resources', 'is')).toEqual(['deleted_at', null]);
  });
});
