import { t, Dialog } from '@ab/web-kit';
import { CancelActions } from './CancelActions';
import type { TeacherCancelDialogProps } from './TeacherCancelDialog.types';
import { useTeacherCancelDialog } from './use-teacher-cancel-dialog';

/** Cancels this lesson only with a required reason; the API refuses proposals once cancelled. */
export function TeacherCancelDialog(props: TeacherCancelDialogProps) {
  const { form, formId, messages } = useTeacherCancelDialog(props);
  return (
    <form.AppForm>
      <Dialog
        title={t.teacherBoard.cancelTitle}
        description={t.teacherBoard.cancelHint}
        onClose={props.onClose}
        actions={
          <CancelActions {...props}>
            <form.FormSubmit form={formId} label={t.teacherBoard.cancelSubmit} variant="danger" />
          </CancelActions>
        }
      >
        <form.FormFrame id={formId} messages={messages}>
          <form.AppField name="reason">
            {(f) => (
              <f.TextField
                label={t.teacherBoard.reason}
                required
                maxLength={500}
                messages={messages}
              />
            )}
          </form.AppField>
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
