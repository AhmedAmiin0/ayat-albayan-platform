import type { ClockCycle } from '@ab/time';
import { t } from '@ab/mobile-kit';
import { errorCode } from '@/core/lib/http/error-code';
import { rescheduleFailure } from '@/teaching';

const ownText = () =>
  new Map([
    ['lesson_ended', t.sales.lessonActions.confirmEnded],
    ['invalid_transition', t.sales.lessonActions.confirmInvalid],
  ]);

/** Own wording for lesson_ended and invalid_transition; the lessons wording for anything else. */
export function confirmFailureText(error: unknown, cycle: ClockCycle, tz: string): string {
  const own = ownText().get(errorCode(error) ?? '');
  if (own !== undefined) return own;
  const failure = rescheduleFailure(error, cycle, tz);
  return failure.kind === 'error' ? failure.text : t.common.error;
}
