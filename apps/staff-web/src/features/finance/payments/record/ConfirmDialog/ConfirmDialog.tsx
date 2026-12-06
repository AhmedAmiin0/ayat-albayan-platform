import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { ConfirmDialogProps } from './ConfirmDialog.types';
import { useConfirmDialog } from './use-confirm-dialog';

/** A money correction asks once more before it happens (delete a payment, void, un-pay, reopen). */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { form, formId, asked, messages, check } = useConfirmDialog(props);
  return (
    <form.AppForm>
      <Dialog
        title={props.title}
        onClose={props.onClose}
        compact={!asked}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.cancel}
            </Button>
            <form.FormSubmit
              form={formId}
              variant="danger"
              label={props.confirmLabel}
              blocked={props.pending}
            />
          </>
        }
      >
        <form.FormFrame id={formId}>
          {props.children}
          {asked && (
            <form.AppField name="reason" validators={{ onSubmit: check }}>
              {(f) => <f.TextField label={t.finance.reason} messages={messages} required />}
            </form.AppField>
          )}
          {props.error && <FormAlert>{props.error}</FormAlert>}
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
