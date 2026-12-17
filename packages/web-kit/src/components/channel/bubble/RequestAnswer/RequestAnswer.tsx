import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RequestAnswerProps } from './RequestAnswer.types';
import { RequestStep } from './RequestStep';
import { useRequestAnswer } from './use-request-answer';

/**
 * The teacher's answer to a family's reschedule request (docs/72 Part 7 item 2): «accept» moves
 * the lesson, so it asks once in place; «decline» opens an optional note for the family.
 */
export function RequestAnswer(p: RequestAnswerProps) {
  const v = useRequestAnswer(p);
  return (
    <div
      ref={v.focusRef}
      tabIndex={-1}
      role="group"
      aria-label={t.studentChannel.cards.rescheduleRequest}
      className="grid gap-2 outline-none"
    >
      <RequestStep {...p} {...v} />
    </div>
  );
}
