import { addCalendarDays } from '@ab/time';

// Sales start day (docs/16 row 24): past days only when already started, at most a year back.

/** How far back an already-started subscription may start. */
export const SALES_START_BACK_DAYS = 365;

export type SalesStartProblem = 'start_date_not_allowed' | 'start_date_past' | 'start_date_too_old';

export interface SalesStartInput {
  /** YYYY-MM-DD as sent; undefined = the default day. */
  startsOn?: string | undefined;
  alreadyStarted?: boolean | undefined;
  /** Holds subscriptions.set_start_date. */
  canSet: boolean;
  /** Today in the academy's zone, YYYY-MM-DD (the default day). */
  today: string;
}

export type SalesStartResult =
  | { ok: true; startsOn: string }
  | { ok: false; code: SalesStartProblem };

/** YYYY-MM-DD minus n days (addCalendarDays, negated). */
export function daysBefore(day: string, n: number): string {
  return addCalendarDays(day, -n);
}

export function salesStartDate(input: SalesStartInput): SalesStartResult {
  const { startsOn, today } = input;
  if (!input.canSet) return withoutStartRight(input);
  if (startsOn === undefined || startsOn >= today) return { ok: true, startsOn: startsOn ?? today };
  return pastStart(startsOn, input);
}

/** Without the right: only the default day, and only for a package not started yet. */
function withoutStartRight({ startsOn, today, alreadyStarted }: SalesStartInput): SalesStartResult {
  const onToday = startsOn === undefined || startsOn === today;
  return onToday && !alreadyStarted
    ? { ok: true, startsOn: today }
    : { ok: false, code: 'start_date_not_allowed' };
}

function pastStart(startsOn: string, input: SalesStartInput): SalesStartResult {
  if (!input.alreadyStarted) return { ok: false, code: 'start_date_past' };
  return startsOn < daysBefore(input.today, SALES_START_BACK_DAYS)
    ? { ok: false, code: 'start_date_too_old' }
    : { ok: true, startsOn };
}

// Used before the platform (migration 932): only with a past start, never the whole package.

export type UsedBeforeProblem =
  | 'used_before_not_allowed'
  | 'used_before_needs_past_start'
  | 'used_before_too_many';

export interface UsedBeforeInput {
  lessonsUsedBefore: number;
  /** The start day the package is stored with, YYYY-MM-DD. */
  startsOn: string;
  /** Today in the academy's zone, YYYY-MM-DD. */
  today: string;
  canSet: boolean;
  lessonsTotal: number;
}

/**
 * Why lessonsUsedBefore is refused (403 for not_allowed, 400 otherwise); null = accepted. 0 is
 * always fine.
 */
export function usedBeforeProblem(input: UsedBeforeInput): UsedBeforeProblem | null {
  if (input.lessonsUsedBefore === 0) return null;
  if (!input.canSet) return 'used_before_not_allowed';
  if (input.startsOn >= input.today) return 'used_before_needs_past_start';
  return input.lessonsUsedBefore <= usedBeforeMax(input.lessonsTotal)
    ? null
    : 'used_before_too_many';
}

/**
 * The stepper's last value: every lesson but one, whatever the course days; with fewer lessons left
 * than days a week the course books just those (planSeries drops the later days).
 */
export function usedBeforeMax(lessonsTotal: number): number {
  return Math.max(0, lessonsTotal - 1);
}
