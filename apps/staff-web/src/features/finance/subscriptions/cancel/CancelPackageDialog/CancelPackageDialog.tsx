import { Button, Field, FormAlert, Input, Dialog, t } from '@ab/web-kit';
import type { CancelPackageDialogProps } from './CancelPackageDialog.types';
import { useCancelPackageDialog } from './use-cancel-package-dialog';

/** Cancelled, never deleted; the API refuses a package with money or lessons (409). */
export function CancelPackageDialog(props: CancelPackageDialogProps) {
  const d = useCancelPackageDialog(props);
  return (
    <Dialog
      title={d.c.title}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.back}
          </Button>
          <Button type="submit" form={d.formId} variant="danger" disabled={d.pending || d.checking}>
            {d.c.confirm}
          </Button>
        </>
      }
    >
      <form id={d.formId} className="grid gap-4" onSubmit={d.submit} noValidate>
        <p className="text-sm font-semibold text-ink">{props.label}</p>
        <p className="text-sm text-ink-2">{d.c.body}</p>
        {d.lessonsText && <p className="text-sm font-semibold text-danger">{d.lessonsText}</p>}
        <Field label={d.c.reason}>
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
