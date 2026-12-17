import type { CallButtonState } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import { t } from '@ab/mobile-kit';

type Disabled = Extract<CallButtonState, { kind: 'disabled' }>;

/** The disabled button's words: the next lesson on the student's clock, or none ahead. */
export function disabledLabel(state: Disabled, clock: ClockOptions): string {
  const words = t.portal.lessonLive;
  return state.reason === 'before_window'
    ? words.nextAt.replace('{when}', lessonWhenAt(new Date(state.startsAt), clock))
    : words.noLesson;
}
