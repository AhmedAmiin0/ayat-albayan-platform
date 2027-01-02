import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { toBookOf } from '@/modules/teaching/booking/core/course-count';

const NOW = new Date('2027-01-20T10:00:00Z');
const sub = (id: string, over: object = {}) => ({
  ...{ id, status: 'active', cancel_kind: null, starts_on: '2027-01-10' },
  ...over,
});
const ahead = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    lesson: {
      id: `l${i}`,
      starts_at: `2027-02-${String(10 + i)}T14:00:00Z`,
      rule: { package: '8' },
    },
  }));
const balance = (subscription_id: string, remaining: number) => ({ subscription_id, remaining });

interface World {
  places?: object[];
  packages?: object[];
  balances?: object[];
  open?: object[];
}

function world({ places = [{ counted: true }], packages, balances, open = [] }: World) {
  return fakeDb({
    lesson_students: [{ data: places }, { data: open }],
    subscriptions: [{ data: packages ?? [sub('p1')] }],
    v_subscription_balance: [{ data: balances ?? [balance('p1', 8)] }],
    students: [{ data: { tz: 'Asia/Riyadh' } }],
  });
}
const ask = ['s1', 'p1'] as const;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

describe('toBookOf', () => {
  it('never on the course of another student: null, and nothing else is read', async () => {
    const t = world({ places: [] });
    expect(await toBookOf(t.db, ...ask)).toBeNull();
    expect(t.trips).toEqual(['lesson_students']);
    expect(t.argsOf('lesson_students', 'neq')).toEqual(['lesson.rule.sub.student_id', 's1']);
    const asked = t.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(asked).toContainEqual(['counted', true]);
  });

  it('6 of 8 ahead: 2; 2 held and taken off: 6; all ahead: none', async () => {
    expect(await toBookOf(world({ open: ahead(6) }).db, ...ask)).toBe(2);
    expect(await toBookOf(world({ balances: [balance('p1', 6)] }).db, ...ask)).toBe(6);
    expect(await toBookOf(world({ open: ahead(8) }).db, ...ask)).toBe(0);
  });

  it('lessons before the first day of any package are paid by none', async () => {
    const open = [{ lesson: { ...ahead(1)[0]?.lesson, starts_at: '2027-02-09T14:00:00Z' } }];
    const late = world({ packages: [sub('p1', { starts_on: '2027-02-10' })], open });
    expect(await toBookOf(late.db, ...ask)).toBe(8);
  });

  it('a stopped package pays nothing more, one made by mistake is not there', async () => {
    const stopped = sub('p0', { status: 'cancelled', cancel_kind: 'stopped' });
    const mistake = sub('p-', { status: 'cancelled', cancel_kind: 'unused' });
    const packages = [mistake, stopped, sub('p1')];
    const t = world({ packages, balances: [balance('p0', 5), balance('p1', 8)], open: ahead(3) });
    expect(await toBookOf(t.db, ...ask)).toBe(5);
  });
});
