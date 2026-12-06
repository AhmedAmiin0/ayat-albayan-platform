import { currentServerNow } from '@ab/client-core';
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
export function leadAge(iso: string, now: Date = currentServerNow()): string {
  const ms = Math.max(0, now.getTime() - Date.parse(iso));
  const age = t.mobile.age;
  if (ms < MINUTE) return age.now;
  if (ms < HOUR) return counted(age.minutes, Math.floor(ms / MINUTE));
  if (ms < DAY) return counted(age.hours, Math.floor(ms / HOUR));
  return counted(age.days, Math.floor(ms / DAY));
}
