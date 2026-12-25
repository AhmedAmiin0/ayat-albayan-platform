import { apiErrorCode, isNoAnswer } from '@ab/client-core';
import { t, type Clock } from '@ab/web-kit';
import { conflictsOf, lessonErrorText } from '@/features/teaching/schedule/api';
import { conflictText } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import type { RowAnswer } from './decisions.types';

type ZonedClock = Clock & { tz: string };

const S = t.hr.standIn;
/** The lesson drawer names some of these codes in its own words; here a decision was refused. */
const REFUSED: Readonly<Record<string, string>> = {
  ...S.errors,
  not_in_leave: S.errors.leave_decided,
  stale_time: S.web.staleTime,
  hr_part_off: S.web.off,
};

/** The first clash is enough to choose again. */
function refusedText(error: unknown, clock: ZonedClock): string {
  const clash = conflictsOf(error)?.[0];
  if (clash) return conflictText(clash, clock);
  return REFUSED[apiErrorCode(error) ?? ''] ?? lessonErrorText(error);
}

/** Without an answer the decision may be saved already, so it is never called refused. */
export const answerOf = (error: unknown, clock: ZonedClock): RowAnswer =>
  isNoAnswer(error)
    ? { state: 'unsure', reason: S.web.unsure }
    : { state: 'failed', reason: refusedText(error, clock) };

/** The row is another one by now, so trying again in the same sheet cannot help. */
const ROW_CHANGED: ReadonlySet<string> = new Set([
  'invalid_transition',
  'leave_decided',
  'lesson_started',
  'stale_time',
]);
export const isRowChanged = (error: unknown): boolean =>
  isNoAnswer(error) || ROW_CHANGED.has(apiErrorCode(error) ?? '');
