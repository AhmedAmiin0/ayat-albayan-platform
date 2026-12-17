import type { PortalLesson } from '@ab/shared';
import { lessonOptions, type LessonOption } from '../actions';
import type { RescheduleState } from './lesson-screen.types';

const NONE: RescheduleState = { kind: 'none' };
const OPEN: RescheduleState = { kind: 'open' };

/** The request and its withdraw live in their own section, after the resources and the report. */
const isRequestOption = (option: LessonOption): boolean =>
  option === 'request' || option === 'withdraw';

/** Withdraw is offered only while the family's request waits (lessonOptions' WAITING). */
function stateOf(lesson: PortalLesson, options: readonly LessonOption[]): RescheduleState {
  const proposed = lesson.family?.request?.proposed_starts_at;
  if (options.includes('withdraw') && proposed)
    return { kind: 'pending', proposedStartsAt: proposed };
  return options.includes('request') ? OPEN : NONE;
}

/** The same rules as the options menu (lessonOptions): own, open, not started, not a group. */
export const rescheduleState = (lesson: PortalLesson | null, now: Date): RescheduleState =>
  lesson ? stateOf(lesson, lessonOptions(lesson, now)) : NONE;

/** The next lesson card's own options: confirm and excuse only. */
export const cardOptions = (lesson: PortalLesson, now: Date): LessonOption[] =>
  lessonOptions(lesson, now).filter((option) => !isRequestOption(option));
