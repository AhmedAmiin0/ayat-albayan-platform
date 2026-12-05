import { Dialog, t } from '@ab/web-kit';
import { PauseOutcome } from '@/features/teaching/course-pause/PauseOutcome';
import { SheetActions } from '@/features/teaching/course-pause/SheetActions';
import type { CoursePauseSheetProps } from './CoursePauseSheet.types';
import { useCoursePauseSheet } from './use-course-pause-sheet';

/** From (min today), until (optional, min from), reason, then the live preview and the note. */
export function CoursePauseSheet(props: CoursePauseSheetProps) {
  const { form, formId, today, draft, fields, ...sheet } = useCoursePauseSheet(props);
  return (
    <form.AppForm>
      <Dialog
        layout="sheet"
        title={t.coursePause.title}
        onClose={props.onClose}
        actions={
          <SheetActions onClose={props.onClose}>
            <form.FormSubmit
              form={formId}
              label={t.coursePause.confirm}
              busyLabel={t.common.saving}
              blocked={sheet.blocked}
            />
          </SheetActions>
        }
      >
        <form.FormFrame id={formId} messages={fields.from.messages}>
          <form.AppField name="from" validators={{ onChange: sheet.checkFrom }}>
            {(f) => <f.TextField {...fields.from} />}
          </form.AppField>
          <form.AppField
            name="until"
            validators={{ onChangeListenTo: ['from'], onChange: sheet.checkUntil }}
          >
            {(f) => <f.TextField {...fields.until} />}
          </form.AppField>
          <form.AppField name="reason">{(f) => <f.TextField {...fields.reason} />}</form.AppField>
          <PauseOutcome studentId={props.studentId} today={today} draft={draft} />
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
