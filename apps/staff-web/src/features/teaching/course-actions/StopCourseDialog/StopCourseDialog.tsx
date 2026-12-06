import { courseStopErrorCode } from '@ab/client-core';
import { COURSE_STOP_REASON_MAX } from '@ab/shared';
import { Button, FormAlert, Dialog, t } from '@ab/web-kit';
import { StopBody } from '@/features/teaching/course-actions/StopSummary';
import { StopDoneDialog } from '@/features/teaching/course-actions/StopDoneDialog';
import type { StopCourseDialogProps } from './StopCourseDialog.types';
import { useStopCourseDialog } from './use-stop-course-dialog';

const words = t.courseActions.stop;
const errors = t.courseActions.errors;
const MESSAGES = {
  ...errors,
  reason_required: words.reasonRequired,
  ...{ error: errors.generic, noAnswer: errors.generic, savedUnread: errors.generic },
};

/** A short reason shows under its field after confirm; a money problem shows as it is typed. */
export function StopCourseDialog(props: StopCourseDialogProps) {
  const { form, formId, preview, finished, money, liveMoney, open, sending } =
    useStopCourseDialog(props);
  if (finished) {
    return (
      <StopDoneDialog
        done={finished}
        chat={props.chat}
        onClose={() => props.onDone(finished.head)}
      />
    );
  }
  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={props.onClose}>
        {t.common.back}
      </Button>
      <form.FormSubmit
        form={formId}
        variant="danger"
        label={sending ? t.common.saving : words.confirm}
        blocked={!open}
      />
    </>
  );
  const reason = (
    <form.AppField name="reason">
      {(f) => (
        <f.TextField
          label={words.reason}
          hint={words.reasonHint}
          required
          maxLength={COURSE_STOP_REASON_MAX}
          messages={MESSAGES}
        />
      )}
    </form.AppField>
  );
  return (
    <form.AppForm>
      <Dialog layout="sheet" title={words.title} onClose={props.onClose} actions={actions}>
        <form.FormFrame id={formId} messages={MESSAGES}>
          {preview.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
          {preview.data && <StopBody preview={preview.data} reason={reason} money={money} />}
          {liveMoney && <FormAlert>{errors[liveMoney]}</FormAlert>}
          {preview.error && <FormAlert>{errors[courseStopErrorCode(preview.error)]}</FormAlert>}
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
