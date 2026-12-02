import { Button, FormAlert, Dialog, t } from '@ab/web-kit';
import { StopBody } from '@/features/teaching/course-actions/StopSummary';
import { StopDoneDialog } from '@/features/teaching/course-actions/StopDoneDialog';
import type { StopCourseDialogProps } from './StopCourseDialog.types';
import { useStopCourseDialog } from './use-stop-course-dialog';

/** Stops the course, keeps the money unless refunded. */
export function StopCourseDialog(props: StopCourseDialogProps) {
  const s = useStopCourseDialog(props);
  if (s.finished) {
    const head = s.finished.head;
    return (
      <StopDoneDialog done={s.finished} chat={props.chat} onClose={() => props.onDone(head)} />
    );
  }
  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={props.onClose}>
        {t.common.back}
      </Button>
      <Button type="submit" form={s.formId} variant="danger" disabled={!s.canStop}>
        {s.pending ? t.common.saving : t.courseActions.stop.confirm}
      </Button>
    </>
  );
  return (
    <Dialog
      layout="sheet"
      title={t.courseActions.stop.title}
      onClose={props.onClose}
      actions={actions}
    >
      <form id={s.formId} className="grid gap-4" onSubmit={s.submit} noValidate>
        {s.preview.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
        {s.preview.data && (
          <StopBody preview={s.preview.data} reason={s.reasonField} money={s.money} />
        )}
        {s.check.money && <FormAlert>{t.courseActions.errors[s.check.money]}</FormAlert>}
        {s.errorCode && <FormAlert>{t.courseActions.errors[s.errorCode]}</FormAlert>}
      </form>
    </Dialog>
  );
}
