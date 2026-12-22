import { CRM_HANDLE_CHANNELS } from '@ab/shared';
import { t } from '@ab/web-kit';
import { FormDialog } from '@/features/messaging/contacts/FormDialog';
import { TEXT_FIELDS } from '@/features/messaging/contacts/contact/contact-form.helpers';
import type { EditContactDialogProps } from './EditContactDialog.types';
import { useEditContactDialog } from './use-edit-contact-dialog';

/** Only a typed name is editable here: an official record's name wins (docs/77 plan). */
export function EditContactDialog(props: EditContactDialogProps) {
  const { form, dialog, typed } = useEditContactDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...dialog}>
        {CRM_HANDLE_CHANNELS.map((name) => (
          <form.AppField key={name} name={name}>
            {(f) => <f.TextField {...TEXT_FIELDS[name]} />}
          </form.AppField>
        ))}
        {typed ? (
          <form.AppField name="name">{(f) => <f.TextField {...TEXT_FIELDS.name} />}</form.AppField>
        ) : (
          <p className="text-sm text-ink-2">{t.crm.contacts.web.form.nameLocked}</p>
        )}
      </FormDialog>
    </form.AppForm>
  );
}
