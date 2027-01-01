import type { CoverRow } from '@ab/shared';
import { rowNames } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowOutcome, RowOutcomes, Said, SaveSummary, Unsaved } from './LeaveLessons.types';
import { isUnsaved } from './row-outcome';

interface SummaryInput {
  sent: readonly CoverRow[];
  outcomes: RowOutcomes;
  /** The lessons still on the page. */
  shown: ReadonlySet<string>;
  clock: Parameters<typeof rowNames>[1];
}

/**
 * After a save: how many were done, the others that left the page since with their reason, and how
 * many are still on it: on a phone their reasons may be out of sight.
 */
export function saveSummary({ sent, outcomes, shown, clock }: SummaryInput): SaveSummary {
  const count = (rows: readonly CoverRow[], state: RowOutcome['state']) =>
    rows.filter(({ lesson }) => outcomes[lesson.id]?.state === state).length;
  const here = sent.filter(({ lesson }) => shown.has(lesson.id));
  const gone = sent.flatMap((row): Unsaved[] => {
    const lessonId = row.lesson.id;
    const outcome = outcomes[lessonId];
    if (shown.has(lessonId) || !isUnsaved(outcome)) return [];
    return [{ lessonId, ...outcome, ...rowNames(row, clock) }];
  });
  const untold = sent.flatMap((row): Said[] => {
    const outcome = outcomes[row.lesson.id];
    const reason = outcome?.state === 'saved' ? outcome.untold : null;
    return reason === null ? [] : [{ lessonId: row.lesson.id, reason, ...rowNames(row, clock) }];
  });
  return {
    untold,
    saved: count(sent, 'saved'),
    gone,
    refused: count(here, 'failed'),
    unsure: count(here, 'unsure'),
  };
}
