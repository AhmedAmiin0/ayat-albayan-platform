import { Button, Checkbox, Dialog, FormAlert, RadioChips, t } from '@ab/web-kit';
import type { AssignDialogProps } from './AssignDialog.types';
import { useAssignDialog } from './use-assign-dialog';

/** Who may open the book in their lessons. */
export function AssignDialog(props: AssignDialogProps) {
  const v = useAssignDialog(props);
  return (
    <Dialog
      title={v.title}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="button" disabled={v.busy} aria-busy={v.busy} onClick={v.submit}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <RadioChips
          name="book-audience"
          legend={v.title}
          options={v.options}
          value={v.audience}
          onChange={v.setAudience}
        />
        {v.choosing && (
          <fieldset className="grid gap-1">
            <legend className="mb-1 text-sm font-semibold text-ink">
              {t.bookLibrary.assignDialog.teachers}
            </legend>
            {v.teachers.map((tc) => (
              <Checkbox
                key={tc.id}
                label={tc.label}
                checked={tc.checked}
                onCheckedChange={(on) => v.toggle(tc.id, on)}
              />
            ))}
          </fieldset>
        )}
        {v.error && <FormAlert>{v.error}</FormAlert>}
        {v.saveFailed && <FormAlert>{t.bookLibrary.saveFailed}</FormAlert>}
      </div>
    </Dialog>
  );
}
