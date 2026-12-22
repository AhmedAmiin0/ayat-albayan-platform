import { FormDialog } from '@/features/messaging/contacts/FormDialog';
import type { TagDialogProps } from './TagDialog.types';
import { ToneChoice } from './ToneChoice';
import { NAME_FIELD } from './tag-dialog.helpers';
import { useTagDialog } from './use-tag-dialog';

/** A tag's colour is one of the six avatar tones, never a free colour (AA in both themes). */
export function TagDialog(props: TagDialogProps) {
  const { form, dialog, tones } = useTagDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...dialog}>
        <form.AppField name="name">{(f) => <f.TextField {...NAME_FIELD} />}</form.AppField>
        <form.AppField name="color">
          {(f) => <ToneChoice tones={tones} value={f.state.value} onChange={f.handleChange} />}
        </form.AppField>
      </FormDialog>
    </form.AppForm>
  );
}
