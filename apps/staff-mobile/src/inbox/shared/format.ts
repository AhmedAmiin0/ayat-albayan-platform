import { currentServerNow } from '@ab/client-core';
import type { ThreadView } from '@ab/shared';
import type { ClockCycle } from '@ab/time';
import { clockIn } from '@/core/lib/clock';
import { t } from '@ab/mobile-kit';
import type { PluralForm } from '@ab/core';

// Hermes lacks Intl.RelativeTimeFormat and PluralRules, so ages use ar.json forms (docs/07 §2).

/** Arabic count form: 1, 2, 3–10 (by the last two digits), everything else. */
export function pluralForm(n: number): PluralForm {
  if (n === 1) return 'one';
  if (n === 2) return 'two';
  const rest = n % 100;
  return rest >= 3 && rest <= 10 ? 'few' : 'other';
}

function counted(forms: Record<PluralForm, string>, n: number): string {
  return forms[pluralForm(n)].replace('{n}', String(n));
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const age = t.mobile.age;
/** Largest unit first: an age is told in the first unit it reaches. */
const LADDER = [
  { unit: DAY, forms: age.days },
  { unit: HOUR, forms: age.hours },
  { unit: MINUTE, forms: age.minutes },
] as const;

/** Minutes under an hour, hours under a day, then days; under a minute is «now». */
function ageOfMs(ms: number): string {
  const step = LADDER.find(({ unit }) => ms >= unit);
  return step ? counted(step.forms, Math.floor(ms / step.unit)) : age.now;
}

/** Lead age, like the web inbox column. */
export const leadAge = (iso: string, now: Date = currentServerNow()): string =>
  ageOfMs(Math.max(0, now.getTime() - Date.parse(iso)));

/** A wait the server counted in minutes (the team's oldest unanswered message). */
export const waitAge = (minutes: number): string => ageOfMs(Math.max(0, minutes) * MINUTE);

/** When the cached list was last fetched, in the viewer's `tz` (R-MOB-03). */
export function clockAt(epochMs: number, cycle: ClockCycle, tz: string): string {
  return clockIn(new Date(epochMs), tz, cycle);
}

type Kinded = Pick<ThreadView, 'guardian_id' | 'teacher_id' | 'lead_id'>;

/** Never shows the number itself. */
export function kindLabel(thread: Kinded | null | undefined): string {
  if (thread?.guardian_id) return t.inbox.kind.guardian;
  if (thread?.teacher_id) return t.inbox.kind.teacher;
  if (thread?.lead_id) return t.inbox.kind.lead;
  return t.inbox.unknownNumber;
}

const hasLetter = (name: string): boolean => /\p{L}/u.test(name);

/**
 * The chat's name as shown. For a teacher a name without a letter is a masked or bare number
 * (docs/71 Part 2), so it counts as no name and the kind label shows instead.
 */
export const shownName = (name: string | null | undefined, teacher: boolean): string | null =>
  name && (!teacher || hasLetter(name)) ? name : null;
