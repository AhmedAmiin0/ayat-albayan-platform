import type { PrefilledPick } from '@ab/shared';
import type { PackageSize } from '@ab/catalog';

// The reduced flows of the booking wizard (teacher → slot → review): the assistant's course of a
// subscription, and a new trial date for an existing student. Types only.

/** The course of a subscription: the assistant's she sold, or the admin's (R-ASST-01). */
export interface CourseDraft {
  /** The most days a week to pick, one at least (courseDaysFit); null = a custom count, any. */
  perWeek: number | null;
  /** The admin books this package's course: sent as subscriptionId; never on the assistant's. */
  subscriptionId?: string;
  /** Hold mode: unpaid with an open link, booking saves a draft; absent means false. */
  hold?: boolean;
  /** The lessons to book (courseLessonCount: lessons_total − lessons_used_before): the course stops after it. */
  lessonsTotal: number;
  /** The subscription's package; null = a custom count (labels use lessonsTotal, never the body's package). */
  package: PackageSize | null;
  /** The first local day it may start (courseOpensOn: the subscription's, or after the previous course): the slot grid opens on its week. */
  startsOn: string;
  /** A renewal's first day: never before the previous course ends (courseOpensOn). */
  earliest?: string;
  /** A pick equal to a prefilled one keeps its time (DST-safe); a clash names its day. */
  prefilled?: readonly PrefilledPick[];
}

/** One trial lesson for an existing student (R-SCH-06) via POST {base}/trial-date. */
export interface TrialDateDraft {
  /** The upcoming trial the new date moves (history.upcoming_id); null = a new trial lesson. */
  upcomingId: string | null;
  /** That trial's start (UTC instant) for the move note; null without one. */
  upcomingAt: string | null;
  /** Dates picked so far (history.count): the new one is count + 1 (warnsTrialDate). */
  count: number;
}
