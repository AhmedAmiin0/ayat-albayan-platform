import { DAY_MS } from '@ab/time';
import { badRequest } from './errors';

/** The window is the page (R-NFR-08): at most 31 days per request (docs/10 §3 Lists). */
export const MAX_RANGE_DAYS = 31;
/** The month grid in whole weeks: six weeks at most (GET /lessons/month, /sales/schedule/range). */
export const MONTH_MAX_RANGE_DAYS = 42;

export interface TimeWindow {
  from: Date;
  to: Date;
  teacherId?: string;
}

/** A parsed `?from&to[&teacherId]` → [from, to); 400 range_too_large past `maxDays`. */
export function boundedWindow(
  q: { from: string; to: string; teacherId?: string | undefined },
  maxDays: number,
): TimeWindow {
  const w = { from: new Date(q.from), to: new Date(q.to), teacherId: q.teacherId };
  if (w.to.getTime() - w.from.getTime() > maxDays * DAY_MS) throw badRequest('range_too_large');
  return w;
}
