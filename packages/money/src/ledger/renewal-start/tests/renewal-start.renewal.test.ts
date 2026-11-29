import { describe, expect, it } from 'vitest';
import { aStartPackage } from '../../testing/start-package.builder';
import { renewalStart } from '../renewal-start';

const TODAY = '2026-11-29';
const TERMS = { package: '8', duration: 30, lessons_total: 8 } as const;
const current = aStartPackage({ ends_on: '2026-12-20' });
const ask = (over: Partial<Parameters<typeof renewalStart>[0]> = {}) =>
  renewalStart({
    packages: [current.build()],
    terms: TERMS,
    startsOn: TODAY,
    today: TODAY,
    lessonsUsedBefore: 0,
    ...over,
  });

describe('renewalStart: used lessons and identical open packages', () => {
  it('a renewal never carries lessons used before: 400', () => {
    expect(ask({ lessonsUsedBefore: 2 })).toEqual({
      ok: false,
      code: 'used_before_on_renewal',
      details: {},
    });
  });

  it('the same renewal saved again (default day) is the open one: 409 with its id', () => {
    const packages = [current.build(), current.openRenewal('r1', '2026-12-21').build()];
    expect(ask({ packages })).toEqual({
      ok: false,
      code: 'duplicate_open_package',
      details: { id: 'r1' },
    });
  });

  it('the same renewal on the same chosen day: 409, whatever the price', () => {
    const packages = [current.build(), current.openRenewal('r1', '2026-12-25').build()];
    expect(ask({ packages, startsOn: '2026-12-25' })).toEqual({
      ok: false,
      code: 'duplicate_open_package',
      details: { id: 'r1' },
    });
  });

  it('a renewal with other terms after an open one starts after it, not over it', () => {
    const packages = [current.build(), current.openRenewal('r1', '2026-12-21').build()];
    const other = { ...TERMS, duration: 45 };
    expect(ask({ packages, terms: other })).toEqual({ ok: true, startsOn: '2026-12-22' });
    expect(ask({ packages, terms: other, startsOn: '2026-12-21' })).toMatchObject({
      code: 'renewal_overlaps_current',
    });
  });

  it('an unpaid current package with lessons used here is not a duplicate of its renewal', () => {
    const unpaid = current.with({ status: 'unpaid' }).build();
    expect(ask({ packages: [unpaid] })).toEqual({ ok: true, startsOn: '2026-12-21' });
  });

  it('a paid or touched package of the same terms on that day is no twin: an overlap', () => {
    const paid = current.openRenewal('r1', '2026-12-21').with({ status: 'active' }).build();
    expect(ask({ packages: [current.build(), paid] })).toEqual({
      ok: true,
      startsOn: '2026-12-22',
    });
    expect(ask({ packages: [current.build(), paid], startsOn: '2026-12-21' })).toMatchObject({
      code: 'renewal_overlaps_current',
    });
  });

  it('the three copies of the incident (the old start, unpaid): one more is a 409 on that day', () => {
    const copies = ['c1', 'c2'].map((id) => current.openRenewal(id, '2026-11-01').build());
    const packages = [current.build(), ...copies];
    expect(ask({ packages, startsOn: '2026-11-01' })).toEqual({
      ok: false,
      code: 'duplicate_open_package',
      details: { id: 'c1' },
    });
  });
});
