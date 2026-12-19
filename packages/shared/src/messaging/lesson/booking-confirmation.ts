import type { Locale } from '@ab/core';
import { clockOf, type ClockOptions, weekdayDayMonth } from '@ab/time';
import { meetingLinkParts, type MeetingHost } from './meeting-link';

// Queued booking confirmation (R-SCH-06, R-LES-02). Three Meta-approved templates, all with
// {{1}} = name and {{2}} = date/time text; the two link templates add a URL button whose
// parameter is the part after the host (the Meet code or the Jitsi room slug).

export const BOOKING_TEMPLATE_KEYS = [
  'booking_confirmation',
  'booking_confirmation_meet',
  'booking_confirmation_plain',
] as const;
export type BookingTemplateKey = (typeof BOOKING_TEMPLATE_KEYS)[number];

export interface BookingTemplate {
  key: BookingTemplateKey;
  /** URL-button parameter (meeting code / room slug); null for the plain template. */
  button: string | null;
}

const BY_HOST: Record<MeetingHost, BookingTemplateKey> = {
  jitsi: 'booking_confirmation',
  meet: 'booking_confirmation_meet',
};

/** meet.jit.si/<slug> → booking_confirmation, meet.google.com/<code> → _meet, else → _plain. */
export function bookingConfirmationTemplate(
  meetingLink: string | null | undefined,
): BookingTemplate {
  const { host, slug } = meetingLinkParts(meetingLink);
  return host ? { key: BY_HOST[host], button: slug } : { key: 'booking_confirmation_plain', button: null };
}

/** lessonWhenText in the 12 or 24 h cycle the viewer chose. */
export function lessonWhenAt(startsAt: Date, opts: ClockOptions): string {
  return `${weekdayDayMonth(startsAt, opts)} ${clockOf(startsAt, opts)}`;
}

/** Wall-clock in the guardian's `tz`, Western digits; WhatsApp text is always Arabic and 24 h. */
export function lessonWhenText(startsAt: Date, tz: string, locale: Locale = 'ar'): string {
  return lessonWhenAt(startsAt, { tz, locale, cycle: '24' });
}

/** «A, B and C», as en-GB's Intl.ListFormat writes it. */
const englishList = (names: readonly string[]): string =>
  names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} and ${names.slice(-1).join('')}`;

const JOINERS: Record<Locale, (names: readonly string[]) => string> = {
  ar: (names) => names.join(' و'),
  en: englishList,
};

/**
 * The names as one list, word for word what Intl.ListFormat gives for ar-EG and en-GB: the phone
 * apps' Hermes has no Intl.ListFormat, and the staff inbox fills a template's names on the phone.
 */
export function joinNames(names: readonly string[], locale: Locale = 'ar'): string {
  return JOINERS[locale](names);
}

/** The makeup confirmation's {{1}}, so the approved template body reads naturally. */
export function makeupNames(names: readonly string[], locale: Locale = 'ar'): string {
  const joined = joinNames(names, locale);
  if (locale !== 'ar') return `makeup for ${joined}`;
  // Arabic grammar: the prefix before a name starting with the article drops the alef.
  return `تعويضية ${joined.startsWith('ال') ? `لل${joined.slice(2)}` : `لـ${joined}`}`;
}
