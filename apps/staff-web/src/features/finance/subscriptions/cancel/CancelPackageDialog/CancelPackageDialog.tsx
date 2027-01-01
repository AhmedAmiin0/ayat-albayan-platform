import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { CancelPackageDialogProps } from './CancelPackageDialog.types';
import { useCancelPackageDialog } from './use-cancel-package-dialog';

/** Cancelled, never deleted; the API refuses a package with money or lessons (409). */
export function CancelPackageDialog(props: CancelPackageDialogProps) {
  const d = useCancelPackageDialog(props);
  return (
    <d.form.AppForm>
      <Dialog
        title={d.c.title}
        onClose={props.onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.back}
            </Button>
            <d.form.FormSubmit
              form={d.formId}
              variant="danger"
              label={d.c.confirm}
              blocked={d.blocked}
            />
          </>
        }
      >
        <d.form.FormFrame id={d.formId} messages={d.messages}>
          <p className="text-sm font-semibold text-ink">{props.label}</p>
          <p className="text-sm text-ink-2">{d.c.body}</p>
          {d.refusal && <FormAlert>{d.refusal}</FormAlert>}
          {d.lessonsText && <p className="text-sm font-semibold text-danger">{d.lessonsText}</p>}
          <d.form.AppField name="reason">
            {(f) => <f.TextField label={d.c.reason} maxLength={500} messages={d.messages} />}
          </d.form.AppField>
        </d.form.FormFrame>
      </Dialog>
    </d.form.AppForm>
  );
}
