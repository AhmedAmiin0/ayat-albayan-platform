import type { RowState } from '@/features/teaching/schedule/stand-in/decisions';
import { rowNames } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowOutcomes, SaveSummary, Unsaved } from './LeaveLessons.types';

interface SummaryInput {
  sent: readonly RowState[];
  outcomes: RowOutcomes;
  /** The lessons still on the page. */
  shown: ReadonlySet<string>;
  clock: Parameters<typeof rowNames>[1];
}

/**
 * After a save: how many were done, and the refused ones that somebody else decided since. Null
 * when there is neither: the refused rows on the page speak for themselves.
 */
export function saveSummary({ sent, outcomes, shown, clock }: SummaryInput): SaveSummary | null {
  const outcomeOf = ({ row }: RowState) => outcomes[row.lesson.id];
  const gone = sent.flatMap((s): Unsaved[] => {
    const outcome = outcomeOf(s);
    const lessonId = s.row.lesson.id;
    if (outcome?.state !== 'failed' || shown.has(lessonId)) return [];
    return [{ lessonId, reason: outcome.reason, ...rowNames(s.row, clock) }];
  });
  const saved = sent.filter((s) => outcomeOf(s)?.state === 'saved').length;
  return saved + gone.length === 0 ? null : { saved, gone };
}
