import { Button, Field, FormAlert, Input, Dialog, t } from '@ab/web-kit';
import type { CancelPackageDialogProps } from './CancelPackageDialog.types';
import { useCancelPackageDialog } from './use-cancel-package-dialog';

/** Cancelled, never deleted; the API refuses a package with money or lessons (409). */
export function CancelPackageDialog(props: CancelPackageDialogProps) {
  const { label, onClose } = props;
  const d = useCancelPackageDialog(props);
  const c = t.subscriptions.cancel;
  return (
    <Dialog
      title={c.title}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.back}
          </Button>
          <Button type="submit" form={d.formId} variant="danger" disabled={d.pending}>
            {c.confirm}
          </Button>
        </>
      }
    >
      <form id={d.formId} className="grid gap-4" onSubmit={d.submit} noValidate>
        <p className="text-sm font-semibold text-ink">{label}</p>
        <p className="text-sm text-ink-2">{c.body}</p>
        {d.lessonsText && <p className="text-sm font-semibold text-danger">{d.lessonsText}</p>}
        <Field label={c.reason}>
          {(p) => (
            <Input
              {...p}
              value={d.reason}
              maxLength={500}
              onChange={(e) => d.setReason(e.target.value)}
            />
          )}
        </Field>
        {d.errorText && <FormAlert>{d.errorText}</FormAlert>}
      </form>
    </Dialog>
  );
}
