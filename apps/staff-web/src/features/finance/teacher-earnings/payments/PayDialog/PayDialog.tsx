import { Dialog, FormAlert, t } from '@ab/web-kit';
import { CancelActions } from '@/features/finance/payments';
import { PayFields } from './PayFields';
import type { PayDialogProps } from './PayDialog.types';
import { usePayDialog } from './use-pay-dialog';

export function PayDialog(props: PayDialogProps) {
  const pay = usePayDialog(props);
  return (
    <pay.form.AppForm>
      <Dialog
        title={t.earnings.payFor.replace('{teacher}', props.teacher.name)}
        onClose={pay.close}
        held={pay.busy}
        actions={
          <CancelActions onClose={pay.close} busy={pay.busy}>
            <pay.form.FormSubmit
              form={pay.formId}
              label={pay.busy ? t.earnings.saving : t.earnings.confirm}
              busyLabel={t.earnings.saving}
              blocked={pay.blocked}
            />
          </CancelActions>
        }
      >
        <pay.form.FormFrame id={pay.formId} messages={pay.messages}>
          <p className="text-sm text-ink-2">{pay.summary}</p>
          <fieldset className="min-w-0" disabled={pay.busy}>
            <PayFields
              form={pay.form}
              messages={pay.messages}
              today={pay.today}
              dayHint={pay.dayHint}
            />
          </fieldset>
          {pay.earlier && <FormAlert>{pay.earlier}</FormAlert>}
          {pay.refusal && <FormAlert>{pay.refusal}</FormAlert>}
        </pay.form.FormFrame>
      </Dialog>
    </pay.form.AppForm>
  );
}
