import type { LessonStatus } from '@ab/catalog';
import { lessonStatusStyle, type StatusStyle } from '@ab/money';
import { type LessonView, needsConfirmation } from '@ab/schedule';

// Needs confirmation only while settings.lesson_confirmation_required is on; else neutral look.

/** A scheduled lesson when no confirmation is required: informational, waiting. */
export const UPCOMING_LESSON_STYLE: StatusStyle = { tone: 'neutral', glyph: 'hollow' };

/** What a status word reads: a lesson somebody else holds at its hour is closed, never moved. */
export type ShownStatus = LessonStatus | 'given_to_stand_in';

/** The one place that asks for the server's mark (docs/81-hr.md §5.7). */
export const shownStatus = (
  lesson: Pick<LessonView, 'status' | 'given_to_stand_in'>,
): ShownStatus => (lesson.given_to_stand_in ? 'given_to_stand_in' : lesson.status);

/**
 * The words for a status: `labels` (enums.lessonStatus or a short set), `upcoming` when it needs
 * none, `givenAway` when somebody else holds the lesson this time.
 */
export interface LessonStatusWords {
  labels: Readonly<Record<LessonStatus, string>>;
  upcoming: string;
  givenAway: string;
}

const isUpcoming = (status: ShownStatus, required: boolean): boolean =>
  status === 'scheduled' && !needsConfirmation(status, required);

export function lessonStatusLabel(
  status: ShownStatus,
  required: boolean,
  words: LessonStatusWords,
): string {
  if (status === 'given_to_stand_in') return words.givenAway;
  return isUpcoming(status, required) ? words.upcoming : words.labels[status];
}

export function lessonStatusLook(status: ShownStatus, required: boolean): StatusStyle {
  if (status === 'given_to_stand_in') return lessonStatusStyle.rescheduled;
  return isUpcoming(status, required) ? UPCOMING_LESSON_STYLE : lessonStatusStyle[status];
}

