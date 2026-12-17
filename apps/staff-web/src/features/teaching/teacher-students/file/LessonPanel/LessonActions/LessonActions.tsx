import { Button, t } from '@ab/web-kit';
import type { LessonActionsProps } from './LessonActions.types';

/** The next lesson's two actions: move it, or cancel it (it returns to the package). */
export function LessonActions({ onMove, onCancel }: LessonActionsProps) {
  const w = t.teacherLessonPanel;
  return (
    <div role="group" aria-label={w.actions} className="flex flex-wrap gap-2">
      <Button type="button" variant="secondary" onClick={onMove}>
        {w.reschedule}
      </Button>
      <Button type="button" variant="danger-quiet" onClick={onCancel}>
        {w.cancel}
      </Button>
    </div>
  );
}
