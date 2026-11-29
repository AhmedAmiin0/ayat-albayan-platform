import { describe, expect, it } from 'vitest';
import { subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { toStartPackages } from '@/modules/finance/subscriptions/renewal-start/renewal-start.mapper';

const balance = (over: object = {}) => ({
  subscription_id: 's1',
  student_id: 'st1',
  lessons_total: 8,
  lessons_used: 4,
  remaining: 4,
  is_last: true,
  ended_at: null,
  projected_end_at: null,
  ...over,
});
const row = subRow({ id: 's1', lessons_total: 8, lessons_used_before: 2, starts_on: '2026-11-01' });

describe('toStartPackages: a package’s end and its use on the platform', () => {
  it('a held last lesson wins over the projected one; the day is the academy’s (Riyadh)', () => {
    const b = balance({
      ended_at: '2026-12-20T22:30:00Z',
      projected_end_at: '2026-12-01T10:00:00Z',
    });
    const [p] = toStartPackages([row], { balances: new Map([['s1', b]]), courseEnds: new Map() });
    expect(p).toMatchObject({ ends_on: '2026-12-21', remaining: 4, used_here: 2 });
  });

  it('no lesson day: the course’s last rule day, else none', () => {
    const ends = new Map([['s1', '2027-01-05']]);
    expect(
      toStartPackages([row], { balances: new Map([['s1', balance()]]), courseEnds: ends })[0]
        ?.ends_on,
    ).toBe('2027-01-05');
    expect(toStartPackages([row], { balances: new Map(), courseEnds: new Map() })[0]).toMatchObject(
      {
        ends_on: null,
        remaining: 6,
        used_here: 0,
      },
    );
  });
});
