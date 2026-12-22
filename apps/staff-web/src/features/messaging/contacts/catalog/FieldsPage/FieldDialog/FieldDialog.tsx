import { FormDialog } from '@/features/messaging/contacts/FormDialog';
import type { FieldDialogProps } from './FieldDialog.types';
import { KindSelect } from './KindSelect';
import { TEXT_FIELDS } from './field-dialog.helpers';
import { useFieldDialog } from './use-field-dialog';

/** The kind is chosen once: an existing field keeps it (the API never changes it). */
export function FieldDialog(props: FieldDialogProps) {
  const { form, dialog, kinds, fixedKind } = useFieldDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...dialog}>
        <form.AppField name="kind">
          {(f) => (
            <KindSelect
              value={f.state.value}
              onChange={f.handleChange}
              disabled={fixedKind}
              kinds={kinds}
            />
          )}
        </form.AppField>
        <form.AppField name="name">{(f) => <f.TextField {...TEXT_FIELDS.name} />}</form.AppField>
        <form.AppField name="choices">
          {(f) => <f.TextField {...TEXT_FIELDS.choices} />}
        </form.AppField>
      </FormDialog>
    </form.AppForm>
  );
}
