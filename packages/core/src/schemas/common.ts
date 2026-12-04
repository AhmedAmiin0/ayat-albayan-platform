import { z } from 'zod';
import { normalizePhone } from '../phone';
import { readableName } from '../text';

/** Any typed phone → E.164 (R-STU-02). The issue message is the PhoneResult reason. */
export const phoneE164 = z.string().transform((value, ctx) => {
  const r = normalizePhone(value);
  if (r.ok) return r.e164;
  ctx.addIssue({ code: 'custom', message: r.reason });
  return z.NEVER;
});

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** IANA time zone, required on every person (R-SCH-01, rule 6). */
export const timeZone = z.string().refine(isTimeZone, { message: 'invalid_time_zone' });

/** Wall-clock "HH:MM" (24h) — never free text (rule 6). */
export const timeOfDay = z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, 'invalid_time');

/** A calendar day "YYYY-MM-DD", read in the zone that owns it. */
export const localDate = z.iso.date();

/** An ISO-8601 instant; the offset is required so it never reads as a local wall-clock time. */
export const instant = z.iso.datetime({ offset: true });

export const requiredText = z.string().trim().min(1);
export const optionalText = z.string().trim().min(1).nullish();

/** A typed person's name: at least two letters and no chat handle (docs/65 DATA-9). */
export const personName = z
  .string()
  .trim()
  .min(1, { abort: true })
  .refine((name) => readableName(name) !== null, { message: 'unreadable_name' });
