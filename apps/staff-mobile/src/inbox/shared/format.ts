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

/** Lead age, like the web inbox column: minutes under an hour, hours under a day, then days. */
export function leadAge(iso: string, now: Date = new Date()): string {
  const ms = Math.max(0, now.getTime() - Date.parse(iso));
  const age = t.mobile.age;
  if (ms < MINUTE) return age.now;
  if (ms < HOUR) return counted(age.minutes, Math.floor(ms / MINUTE));
  if (ms < DAY) return counted(age.hours, Math.floor(ms / HOUR));
  return counted(age.days, Math.floor(ms / DAY));
}

/** When the cached list was last fetched, in the viewer's `tz` (R-MOB-03). */
export function clockAt(epochMs: number, cycle: ClockCycle, tz: string): string {
  return clockIn(new Date(epochMs), tz, cycle);
}

const KIND_IDS = ['guardian_id', 'teacher_id', 'lead_id'] as const;
const KIND_WORD = {
  guardian_id: t.inbox.kind.guardian,
  teacher_id: t.inbox.kind.teacher,
  lead_id: t.inbox.kind.lead,
} as const satisfies Record<(typeof KIND_IDS)[number], string>;

/** Never shows the number itself; the first linked id in KIND_IDS order names the chat. */
export function kindLabel(thread: ThreadView | null | undefined): string {
  const kind = KIND_IDS.find((id) => thread?.[id]);
  return kind ? KIND_WORD[kind] : t.inbox.unknownNumber;
}
