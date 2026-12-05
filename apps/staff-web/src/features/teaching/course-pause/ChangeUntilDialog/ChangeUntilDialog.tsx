import { t, Dialog, Button } from '@ab/web-kit';
import type { ChangeUntilDialogProps } from './ChangeUntilDialog.types';
import { useChangeUntilDialog } from './use-change-until-dialog';

/** An end before the pause starts shows as it is typed and keeps save off. */
export function ChangeUntilDialog(props: ChangeUntilDialogProps) {
  const { form, formId, messages, min, wrong, check } = useChangeUntilDialog(props);
  return (
    <form.AppForm>
      <Dialog
        layout="sheet"
        title={t.coursePause.changeUntilTitle}
        onClose={props.onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.cancel}
            </Button>
            <form.FormSubmit form={formId} label={t.coursePause.save} blocked={wrong} />
          </>
        }
      >
        <form.FormFrame id={formId} messages={messages}>
          <form.AppField name="untilDate" validators={{ onChange: check }}>
            {(f) => (
              <f.TextField
                type="date"
                dir="ltr"
                min={min}
                label={t.coursePause.until}
                hint={t.coursePause.untilHint}
                messages={messages}
              />
            )}
          </form.AppField>
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
