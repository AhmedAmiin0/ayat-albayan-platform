import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { InstantTeacherField } from '@/features/teaching/meetings/instant/InstantTeacherField';
import { MeetingStudentPicker } from '@/features/teaching/meetings/MeetingStudentPicker';
import { DurationField } from './DurationField';
import type { InstantLessonDialogProps } from './InstantLessonDialog.types';
import { StartAnyway } from './StartAnyway';
import { useInstantLessonDialog } from './use-instant-lesson-dialog';

/** Starts now with the room open; a 409 clash lets the admin start anyway with a reason. */
export function InstantLessonDialog(props: InstantLessonDialogProps) {
  const v = useInstantLessonDialog(props);
  return (
    <Dialog
      title={t.meetings.dialogTitle}
      description={t.meetings.dialogHint}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="button" disabled={v.isStarting} onClick={v.submit}>
            {v.isStarting ? t.meetings.starting : t.meetings.start}
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <MeetingStudentPicker picked={v.draft.students} onPicked={v.pickStudents} />
        {v.missing === 'students' && <FormAlert>{t.meetings.noStudents}</FormAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <InstantTeacherField
            teachers={v.teachers}
            studentGender={v.studentGender}
            disabled={v.draft.students.length === 0}
            error={v.missing === 'teacher' ? t.meetings.noTeacher : undefined}
            value={v.draft.teacherId}
            onChange={(teacherId) => v.change({ teacherId })}
          />
          <DurationField
            value={v.draft.durationMin}
            onChange={(durationMin) => v.change({ durationMin })}
          />
        </div>
        {v.clashes && (
          <StartAnyway
            clashes={v.clashes}
            reason={v.draft.reason}
            isReasonMissing={v.missing === 'reason'}
            onReason={(reason) => v.change({ reason })}
          />
        )}
        {v.failure && <FormAlert>{v.failure}</FormAlert>}
      </div>
    </Dialog>
  );
}
