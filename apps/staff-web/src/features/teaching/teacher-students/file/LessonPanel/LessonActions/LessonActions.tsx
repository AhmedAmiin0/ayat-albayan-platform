import { Button, t } from '@ab/web-kit';
import type { LessonActionsProps } from './LessonActions.types';
import { useLessonActions } from './use-lesson-actions';

/**
 * The next lesson's two actions: move it, or cancel it (it returns to the package). From its
 * start both stay visible but disabled, with the reason beside them.
 */
export function LessonActions(p: LessonActionsProps) {
  const { closed, describedBy, reasonId } = useLessonActions(p);
  return (
    <div
      role="group"
      aria-label={t.teacherLessonPanel.actions}
      className="flex flex-wrap items-center gap-2"
    >
      <Button
        type="button"
        variant="secondary"
        disabled={closed}
        aria-describedby={describedBy}
        onClick={p.onMove}
      >
        {t.teacherLessonPanel.reschedule}
      </Button>
      <Button
        type="button"
        variant="danger-quiet"
        disabled={closed}
        aria-describedby={describedBy}
        onClick={p.onCancel}
      >
        {t.teacherLessonPanel.cancel}
      </Button>
      {p.closedReason && (
        <p id={reasonId} className="text-xs text-ink-2">
          {p.closedReason}
        </p>
      )}
    </div>
  );
}
