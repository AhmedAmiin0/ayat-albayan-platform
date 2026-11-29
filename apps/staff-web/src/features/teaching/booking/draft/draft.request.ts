import type { BookingRequest } from '@ab/shared';
import { courseBodyPackage } from '@ab/shared';
import type { PackageSize } from '@ab/catalog';
import type { BookingDraft } from './draft';
import type { PickedRule } from '@ab/schedule';
import { invoiceInput } from './draft.invoice';
import { leadParts } from '@/features/teaching/booking/steps/who/new-student';

// POST /booking body parts (R-SCH-06, R-LEAD-06), in the order the request lists them.

/** Sent for one lesson only (a trial or makeup); a package's rows never set it. */
export const isOutside = (d: Pick<BookingDraft, 'outsideHours' | 'kind'>): boolean =>
  d.outsideHours === true && d.kind !== 'package';

/** No start picked yet, or a makeup without its missed lesson. */
export const lacksSlot = (d: BookingDraft): boolean =>
  !d.startsAt || (d.kind === 'makeup' && !d.missed);

/**
 * The request's package. A course sends courseBodyPackage (the schema needs a paid size; the API
 * ignores it and labels the rule with the subscription's own package): never shown in the UI.
 */
const packageField = (d: Pick<BookingDraft, 'pkg' | 'course'>): { package: PackageSize } => ({
  package: d.course ? courseBodyPackage(d.course) : d.pkg,
});

const dayTimesField = (rule: PickedRule) =>
  rule.dayTimes.length > 0 ? { dayTimes: rule.dayTimes } : {};

const kindField = (d: BookingDraft) =>
  d.kind === 'makeup' ? { makeupOfLessonId: d.missed?.lessonId } : packageField(d);

const invoiceField = (d: BookingDraft) =>
  d.invoice && d.kind !== 'trial' ? { invoice: invoiceInput(d.invoice) } : {};

const outsideField = (d: BookingDraft) => (isOutside(d) ? { outsideHours: true } : {});

/** `override` = the reason to book over conflicts (R-SCH-04). */
const overrideField = (override: string | undefined) =>
  override ? { override: { reason: override } } : {};

export function requestFields(d: BookingDraft, rule: PickedRule, override?: string) {
  return {
    byday: rule.byday,
    startTimeLocal: rule.startTimeLocal,
    ...dayTimesField(rule),
    tz: d.tz,
    durationMin: d.durationMin,
    startsOn: rule.startsOn,
    kind: d.kind,
    ...kindField(d),
    ...invoiceField(d),
    meetingLink: d.meetingLink.trim() || null,
    clientRequestId: d.requestId,
    startsAt: rule.startsAt,
    ...outsideField(d),
    ...overrideField(override),
  };
}

type RequestBase = { teacherId: string } & ReturnType<typeof requestFields>;

const linkedLead = (d: BookingDraft) =>
  d.leadId && d.kind !== 'makeup' ? { leadId: d.leadId } : {};

/** Picked students, else the lead's new student and guardian; neither = not ready. */
export function withWho(d: BookingDraft, base: RequestBase): BookingRequest | null {
  if (d.students.length > 0) {
    return { ...base, studentIds: d.students.map((s) => s.id), ...linkedLead(d) };
  }
  if (!d.leadId || !d.newStudent) return null;
  return {
    ...base,
    leadId: d.leadId,
    ...leadParts(d.newStudent, d),
    ...(d.force ? { force: true } : {}),
  };
}
