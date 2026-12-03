import { Dialog, FormAlert, t } from '@ab/web-kit';
import { MeetingStudentPicker } from '@/features/teaching/meetings/MeetingStudentPicker';
import { ClashPanel } from './ClashPanel';
import type { InstantLessonDialogProps } from './InstantLessonDialog.types';
import { LessonFields } from './LessonFields';
import { StartActions } from './StartActions';
import { useInstantLessonDialog } from './use-instant-lesson-dialog';

/** Starts now with the room open; a 409 clash lets the admin start anyway with a reason. */
export function InstantLessonDialog(props: InstantLessonDialogProps) {
  const s = useInstantLessonDialog(props);
  return (
    <Dialog
      title={t.meetings.dialogTitle}
      description={t.meetings.dialogHint}
      onClose={props.onClose}
      actions={<StartActions pending={s.pending} onCancel={props.onClose} onStart={s.submit} />}
    >
      <div className="grid gap-5">
        <MeetingStudentPicker picked={s.draft.students} onPicked={s.onStudents} />
        {s.shown === 'students' && <FormAlert>{t.meetings.noStudents}</FormAlert>}
        <LessonFields
          teacherId={s.draft.teacherId}
          teachers={s.teachers}
          hasProgram={s.hasProgram}
          teacherMissing={s.shown === 'teacher'}
          durationMin={s.draft.durationMin}
          onTeacher={s.onTeacher}
          onDuration={s.onDuration}
        />
        {s.conflicts && (
          <ClashPanel
            conflicts={s.conflicts}
            reason={s.draft.reason}
            reasonMissing={s.shown === 'reason'}
            onReason={s.onReason}
          />
        )}
        {s.failed && <FormAlert>{t.meetings.error}</FormAlert>}
      </div>
    </Dialog>
  );
}
