import { ACTIVITY_ROLES } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { ListParams } from '@ab/mobile-kit';
import { ascii } from '@/ops/shared/ascii-digits';

/** GET /activity's filters that fit a phone: who (role), what (entity), when (days). */
export interface ActivityFilters {
  role: string;
  entity: string;
  from: string;
  to: string;
}

export const ALL = 'all';
export const NO_FILTERS: ActivityFilters = { role: ALL, entity: ALL, from: '', to: '' };

export const ROLES = ACTIVITY_ROLES;
export const ENTITIES = Object.keys(t.activity.entities);

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const isDay = (v: string): boolean => {
  const s = ascii(v);
  return (
    DAY.test(s) &&
    !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) &&
    new Date(`${s}T00:00:00Z`).toISOString().startsWith(s)
  );
};

type DateError = 'dateInvalid' | 'dateOrder';

/** A typed date that is not a day, or a start after the end; blank is fine (no bound). */
const notADay = (s: string): boolean => s !== '' && !isDay(s);
const outOfOrder = (from: string, to: string): boolean => from !== '' && to !== '' && from > to;

export function dateError(f: Pick<ActivityFilters, 'from' | 'to'>): DateError | null {
  const [from, to] = [ascii(f.from), ascii(f.to)];
  if (notADay(from) || notADay(to)) return 'dateInvalid';
  return outOfOrder(from, to) ? 'dateOrder' : null;
}

const unlessAll = (v: string): string | undefined => (v === ALL ? undefined : v);
const dayParam = (ok: boolean, v: string): string | undefined =>
  ok && v !== '' ? ascii(v) : undefined;

/** Query params of the filters; 'all' and an invalid or blank date are left out. */
export function filterParams(f: ActivityFilters): ListParams {
  const ok = dateError(f) === null;
  return {
    role: unlessAll(f.role),
    entity: unlessAll(f.entity),
    from: dayParam(ok, f.from),
    to: dayParam(ok, f.to),
  };
}

export const isFiltered = (f: ActivityFilters): boolean =>
  Object.values(filterParams(f)).some((v) => v !== undefined);
