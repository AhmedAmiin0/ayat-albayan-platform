import type { StartPackage } from '../renewal-start/renewal-start.types';

const BASE: StartPackage = {
  id: 'p2',
  status: 'active',
  package: '8',
  duration: 30,
  lessons_total: 8,
  starts_on: '2026-11-01',
  remaining: 6,
  used_here: 2,
  ends_on: '2026-11-26',
};

/** A student's package as the renewal rule reads it: by default active, paid, 2 of 8 used. */
export function aStartPackage(over: Partial<StartPackage> = {}) {
  const row: StartPackage = { ...BASE, ...over };
  return {
    /** Unpaid, untouched on the platform, no lesson booked yet. */
    openRenewal: (id: string, startsOn: string) =>
      aStartPackage({
        ...row,
        id,
        status: 'unpaid',
        starts_on: startsOn,
        remaining: 8,
        used_here: 0,
        ends_on: null,
      }),
    usedUp: () => aStartPackage({ ...row, remaining: 0, used_here: row.lessons_total }),
    with: (more: Partial<StartPackage>) => aStartPackage({ ...row, ...more }),
    build: (): StartPackage => row,
  };
}
