import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { PayFields } from './PayFields';
import type { PayDialogProps } from './PayDialog.types';
import { usePayDialog } from './use-pay-dialog';

export function PayDialog(props: PayDialogProps) {
  const pay = usePayDialog(props);
  const { form, messages } = pay;
  return (
    <form.AppForm>
      <Dialog
        title={t.earnings.payFor.replace('{teacher}', props.teacher.name)}
        onClose={props.onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.cancel}
            </Button>
            <form.FormSubmit
              form={pay.formId}
              label={t.earnings.confirm}
              busyLabel={t.earnings.saving}
              blocked={pay.blocked}
            />
          </>
        }
      >
        <form.FormFrame id={pay.formId} messages={messages}>
          <p className="text-sm text-ink-2">{pay.summary}</p>
          <PayFields form={form} messages={messages} today={pay.today} dayHint={pay.dayHint} />
          {pay.refusal && <FormAlert>{pay.refusal}</FormAlert>}
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
