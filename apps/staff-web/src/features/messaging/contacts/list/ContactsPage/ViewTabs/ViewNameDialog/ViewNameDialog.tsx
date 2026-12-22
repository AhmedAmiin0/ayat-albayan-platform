import { FormDialog } from '@/features/messaging/contacts/FormDialog';
import type { ViewNameDialogProps } from './ViewNameDialog.types';
import { NAME_FIELD } from './view-name-dialog.helpers';
import { useViewNameDialog } from './use-view-name-dialog';

/** A saved view is private to the person who saved it (docs/77 plan). */
export function ViewNameDialog(props: ViewNameDialogProps) {
  const { form, dialog } = useViewNameDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...dialog}>
        <form.AppField name="name">{(f) => <f.TextField {...NAME_FIELD} />}</form.AppField>
      </FormDialog>
    </form.AppForm>
  );
}
