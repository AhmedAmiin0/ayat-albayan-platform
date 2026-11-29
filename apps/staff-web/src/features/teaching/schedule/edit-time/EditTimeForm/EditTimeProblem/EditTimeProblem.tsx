import { Button, FormAlert, t } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule/api';
import { lengthText } from '@/features/teaching/schedule/edit-time/edit-time-text';
import { OVERRIDE_LABELS } from '@/features/teaching/schedule/edit-time/EditTimeForm/edit-time-form';
import { ConflictNotice } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import type { EditTimeProblemProps } from './EditTimeProblem.types';

/** A clash to override, a closed payout month, or the save's error, in that order. */
export function EditTimeProblem({ form: f }: EditTimeProblemProps) {
  if (f.conflicts) {
    return (
      <ConflictNotice
        conflicts={f.conflicts}
        teacherTz={f.tz}
        busy={f.save.isPending}
        labels={OVERRIDE_LABELS}
        initialReason={f.value.reason.trim()}
        studentNames={f.names}
        onChangeSlot={() => f.save.reset()}
        onOverride={(reason) => f.save.mutate(reason)}
      />
    );
  }
  if (f.lockText !== null) {
    return (
      <FormAlert>
        {f.lockText}
        <span className="mt-1 block">{t.lessons.timeEdit.startOnly}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-1 -ms-3"
          onClick={f.restoreLength}
        >
          {t.lessons.timeEdit.restoreLength.replace('{len}', lengthText(f.was.durationMin))}
        </Button>
      </FormAlert>
    );
  }
  if (!f.save.isError) return null;
  return <FormAlert>{lessonErrorText(f.save.error)}</FormAlert>;
}
