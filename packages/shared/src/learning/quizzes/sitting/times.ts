import type { AttemptClock, SentTime } from './sitting.types';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
/** A device corrects its clock only from a minute of difference on, so it may be so much ahead. */
const GRACE = MINUTE;
const LATE_FOR = 24 * 60 * MINUTE;

const msOf = (iso: string): number => new Date(iso).getTime();
const isoOf = (ms: number): string => new Date(ms).toISOString();

const lengthOf = (minutes: number, extraPct: number): number =>
  Math.round(minutes * MINUTE * (1 + extraPct / 100));

/** The earlier of her time and the closing: «closes» means sent by then. Null when neither. */
export function endsAt(clock: AttemptClock & { started_at: string }): string | null {
  const { started_at: startedAt, minutes, extra_pct: extraPct, closes_at: closesAt } = clock;
  const ends = [
    ...(minutes === null ? [] : [msOf(startedAt) + lengthOf(minutes, extraPct)]),
    ...(closesAt === null ? [] : [msOf(closesAt)]),
  ];
  return ends.length === 0 ? null : isoOf(Math.min(...ends));
}

/** Whole minutes when the closing cuts her time short, to tell her before she starts. */
export function minutesLeft(clock: AttemptClock & { now: string }): number | null {
  const { now, minutes, extra_pct: extraPct, closes_at: closesAt } = clock;
  if (minutes === null || closesAt === null) return null;
  const left = msOf(closesAt) - msOf(now);
  return left < lengthOf(minutes, extraPct) ? Math.max(0, Math.floor(left / MINUTE)) : null;
}

const inTime = (made: number, end: number): boolean => made <= end + GRACE;
const stillTaken = (now: number, end: number): boolean => now <= end + LATE_FOR;

/**
 * The time to store for an answer, null when it is not taken. An attempt the clock closed still
 * takes for a day what was made in time: the line may have been down. A time a little in the future
 * stays as it is: cut to now, an answer sent again would look newer than the one that replaced it.
 */
export function acceptedTime(sent: SentTime): string | null {
  const now = msOf(sent.now);
  const made = Math.min(msOf(sent.made_at), now + GRACE);
  const end = sent.ends_at === null ? Number.POSITIVE_INFINITY : msOf(sent.ends_at);
  const taken =
    sent.closed_by !== 'person' && inTime(Math.min(made, now), end) && stillTaken(now, end);
  return taken ? isoOf(made) : null;
}
