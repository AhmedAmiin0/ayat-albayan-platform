import { FormDialog } from '@/features/messaging/contacts';
import type { NameDialogProps } from './NameDialog.types';
import { useNameDialog } from './use-name-dialog';

/** The one name field of a pipeline or a stage, new or renamed. */
export function NameDialog(props: NameDialogProps) {
  const { form, dialog, label, messages } = useNameDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...dialog}>
        <form.AppField name="name">
          {(f) => <f.TextField label={label} required maxLength={60} messages={messages} />}
        </form.AppField>
      </FormDialog>
    </form.AppForm>
  );
}
