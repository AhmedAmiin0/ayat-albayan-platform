import { describe, expect, it } from 'vitest';
import { aStartPackage } from '../../testing/start-package.builder';
import { isCurrentPackage, renewalFloor, renewalStart } from '../renewal-start';

const TODAY = '2026-11-29';
const TERMS = { package: '8', duration: 30, lessons_total: 8 } as const;
const ask = (over: Partial<Parameters<typeof renewalStart>[0]> = {}) =>
  renewalStart({
    packages: [],
    terms: TERMS,
    startsOn: TODAY,
    today: TODAY,
    lessonsUsedBefore: 0,
    ...over,
  });

describe('renewalStart: the server decides the first day', () => {
  it('no current package: the day sent (today) is kept', () => {
    expect(ask()).toEqual({ ok: true, startsOn: TODAY });
    expect(ask({ startsOn: '2026-12-05' })).toEqual({ ok: true, startsOn: '2026-12-05' });
  });

  it('a used-up or cancelled package is over: today, and a used count is allowed', () => {
    const packages = [
      aStartPackage().usedUp().build(),
      aStartPackage({ id: 'c', status: 'cancelled' }).build(),
    ];
    expect(ask({ packages, lessonsUsedBefore: 2 })).toEqual({ ok: true, startsOn: TODAY });
  });

  it('the default day of a renewal is the day after the current package’s last lesson', () => {
    const packages = [aStartPackage({ ends_on: '2026-12-20' }).build()];
    expect(ask({ packages })).toEqual({ ok: true, startsOn: '2026-12-21' });
  });

  it('a current package that already ended its lessons: never a past default, today', () => {
    const packages = [aStartPackage({ ends_on: '2026-11-10' }).build()];
    expect(ask({ packages })).toEqual({ ok: true, startsOn: TODAY });
  });

  it('a later day after the current package is accepted as sent', () => {
    const packages = [aStartPackage({ ends_on: '2026-12-20' }).build()];
    expect(ask({ packages, startsOn: '2026-12-25' })).toEqual({ ok: true, startsOn: '2026-12-25' });
  });

  it('the old package’s start (the copied day) is refused with the first allowed day', () => {
    const packages = [aStartPackage({ ends_on: '2026-12-20' }).build()];
    expect(ask({ packages, startsOn: '2026-11-01' })).toEqual({
      ok: false,
      code: 'renewal_overlaps_current',
      details: { from: '2026-12-21', id: packages[0]?.id, status: packages[0]?.status, until: '2026-12-20' },
    });
    expect(ask({ packages, startsOn: '2026-12-20' })).toMatchObject({
      code: 'renewal_overlaps_current',
    });
  });

  it('the overlap names the unpaid package in the way (id, status, last day) so staff can cancel it', () => {
    const unpaid = aStartPackage({ status: 'unpaid', ends_on: '2026-12-26' }).build();
    const result = ask({ packages: [unpaid], startsOn: '2026-12-01', terms: { package: null, duration: 30, lessons_total: 4 } });
    expect(result).toEqual({
      ok: false,
      code: 'renewal_overlaps_current',
      details: { from: '2026-12-27', id: unpaid.id, status: 'unpaid', until: '2026-12-26' },
    });
  });

  it('an overlap whose floor is already past names today as the first day', () => {
    const packages = [aStartPackage({ ends_on: '2026-11-10' }).build()];
    expect(ask({ packages, startsOn: '2026-11-05' })).toEqual({
      ok: false,
      code: 'renewal_overlaps_current',
      details: { from: TODAY, id: packages[0]?.id, status: packages[0]?.status, until: '2026-11-10' },
    });
  });

  it('a package without a known end still holds its first day', () => {
    const packages = [aStartPackage({ ends_on: null, starts_on: '2026-12-01' }).build()];
    expect(ask({ packages })).toEqual({ ok: true, startsOn: '2026-12-02' });
    expect(ask({ packages, startsOn: '2026-12-01' })).toMatchObject({
      code: 'renewal_overlaps_current',
    });
  });

  it('several current packages: after the last of them', () => {
    const packages = [
      aStartPackage({ ends_on: '2026-12-20' }).build(),
      aStartPackage({ id: 'p3', ends_on: '2027-01-10' }).build(),
    ];
    expect(renewalFloor(packages)).toBe('2027-01-11');
  });

  it('a paused package with lessons left is current; a trial or expired one is not', () => {
    expect(isCurrentPackage(aStartPackage({ status: 'paused' }).build())).toBe(true);
    expect(isCurrentPackage(aStartPackage({ status: 'trial' }).build())).toBe(false);
    expect(isCurrentPackage(aStartPackage({ status: 'expired' }).build())).toBe(false);
    expect(renewalFloor([])).toBeNull();
  });
});
