import { t } from '@ab/web-kit';
import { draftProblem } from '@/features/teaching/course-pause/pause-form';
import { PausePreviewLine } from './PausePreviewLine';
import type { PauseOutcomeProps } from './PauseOutcome.types';

/** The live preview of valid dates, then the note that no message is sent. */
export function PauseOutcome({ studentId, today, draft }: PauseOutcomeProps) {
  return (
    <>
      {draftProblem(draft, today) === null && (
        <PausePreviewLine studentId={studentId} from={draft.from} until={draft.until || null} />
      )}
      <p className="text-xs text-ink-3">{t.coursePause.noMessage}</p>
    </>
  );
}
