import type { CallButtonState } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import { t, useClock } from '@ab/web-kit';
import type { Props } from './CallButton.types';

const L = t.portal.lessonLive;

type Disabled = Extract<CallButtonState, { kind: 'disabled' }>;

/** The disabled button's words: the next lesson on the family's clock, or none ahead. */
function disabledText(state: Disabled, clock: ClockOptions): string {
  return state.reason === 'before_window'
    ? L.nextAt.replace('{when}', lessonWhenAt(new Date(state.startsAt), clock))
    : L.noLesson;
}

export function useCallButton({ state, tz }: Props) {
  const clock = { ...useClock(), tz };
  return {
    disabled: state.kind === 'disabled' ? disabledText(state, clock) : null,
    early: state.kind === 'disabled' && state.reason === 'before_window',
  };
}
