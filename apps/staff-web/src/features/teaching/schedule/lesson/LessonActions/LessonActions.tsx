import { Button, FormAlert, t } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule/api';
import { AdminButtons } from '@/features/teaching/schedule/lesson/AdminButtons';
import type { LessonActionsProps } from './LessonActions.types';
import { OutcomeButtons } from './OutcomeButtons';
import { useLessonActions } from './use-lesson-actions';

/** Next steps from `allowed_events` (R-SCH-03/07/08); one primary, which steps down when needed. */
export function LessonActions(props: LessonActionsProps) {
  const { lesson, onCancel, onReschedule, size = 'md' } = props;
  const s = useLessonActions(props);
  return (
    <div className="grid gap-3">
      {s.error && <FormAlert>{lessonErrorText(s.error)}</FormAlert>}
      {s.confirmable && (
        <Button
          type="button"
          variant={s.stepDown ? 'secondary' : 'primary'}
          size={size}
          disabled={s.busy}
          className="w-full"
          onClick={s.onConfirm}
        >
          {t.lessons.event.confirm}
        </Button>
      )}
      <OutcomeButtons outcomes={s.outcomes} size={size} busy={s.busy} onOutcome={s.onOutcome} />
      <AdminButtons
        events={lesson.allowed_events}
        size={size}
        onCancel={onCancel}
        onReschedule={onReschedule}
        onChangeCourse={s.onChangeCourse}
      />
    </div>
  );
}
