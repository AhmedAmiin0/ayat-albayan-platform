import { Button, Dialog, t } from '@ab/web-kit';
import { dateLabel } from '@/features/teaching/schedule';
import type { EditStartDateDialogProps } from './EditStartDateDialog.types';
import { useEditStartDateDialog } from './use-edit-start-date-dialog';

const e = t.salesMoney.startDateEdit;

export function EditStartDateDialog(props: EditStartDateDialogProps) {
  const { form, formId, cleared, messages, min, max } = useEditStartDateDialog(props);
  return (
    <form.AppForm>
      <Dialog
        title={e.title}
        onClose={props.onClose}
        actions={
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {e.cancel}
          </Button>
        }
      >
        <form.FormFrame
          id={formId}
          submitLabel={e.save}
          messages={messages}
          changesOnly
          blocked={cleared}
        >
          <p className="text-sm text-ink-2">
            {e.current.replace('{date}', dateLabel(props.pkg.starts_on))}
          </p>
          <form.AppField name="startsOn">
            {(f) => (
              <f.TextField
                type="date"
                dir="ltr"
                min={min}
                max={max}
                label={e.label}
                hint={e.hint}
                messages={messages}
                required
              />
            )}
          </form.AppField>
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
