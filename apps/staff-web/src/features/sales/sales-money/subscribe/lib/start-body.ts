import {
  salesStartDate,
  usedBeforeProblem,
  type SalesStartProblem,
  type UsedBeforeProblem,
} from '@ab/shared';
import type { StartValue } from '@/features/sales/sales-money/subscribe/SalesStartField';

/** The start fields of POST /sales/subscriptions: none without the permission (API's default). */
export interface StartBody {
  startsOn?: string;
  alreadyStarted?: true;
  lessonsUsedBefore?: number;
}

interface StartOpts {
  canSet: boolean;
  today: string;
  /** Lessons of the chosen package (usedBeforeProblem's bound). */
  lessonsTotal: number;
}

/**
 * The same rules as the API (salesStartDate, usedBeforeProblem) before posting: without
 * subscriptions.set_start_date nothing is sent; with it the day, plus `alreadyStarted` only when
 * ticked, and `lessonsUsedBefore` only then and when > 0.
 */
export function startBody(
  value: StartValue,
  opts: StartOpts,
): { ok: true; body: StartBody } | { ok: false; code: SalesStartProblem | UsedBeforeProblem } {
  if (!opts.canSet) return { ok: true, body: {} };
  const res = salesStartDate({
    startsOn: value.startsOn || undefined,
    alreadyStarted: value.alreadyStarted,
    canSet: true,
    today: opts.today,
  });
  if (!res.ok) return res;
  const used = value.alreadyStarted ? value.usedBefore : 0;
  const problem = usedBeforeProblem({
    lessonsUsedBefore: used,
    startsOn: res.startsOn,
    today: opts.today,
    canSet: true,
    lessonsTotal: opts.lessonsTotal,
  });
  if (problem) return { ok: false, code: problem };
  const body = { startsOn: res.startsOn, ...startedFields(value.alreadyStarted, used) };
  return { ok: true, body };
}

function startedFields(started: boolean, used: number): Omit<StartBody, 'startsOn'> {
  if (!started) return {};
  return used > 0 ? { alreadyStarted: true, lessonsUsedBefore: used } : { alreadyStarted: true };
}
