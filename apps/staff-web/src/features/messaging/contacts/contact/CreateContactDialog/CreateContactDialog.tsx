import { CRM_HANDLE_CHANNELS } from '@ab/shared';
import { PhoneNumberField, t } from '@ab/web-kit';
import { FormDialog } from '@/features/messaging/contacts/FormDialog';
import { TEXT_FIELDS } from '@/features/messaging/contacts/contact/contact-form.helpers';
import type { CreateContactDialogProps } from './CreateContactDialog.types';
import { useCreateContactDialog } from './use-create-contact-dialog';

/** A number, a handle or both; nothing is sent and no lead is made (docs/77 plan). */
export function CreateContactDialog(props: CreateContactDialogProps) {
  const { form, dialog, entry } = useCreateContactDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...dialog}>
        <form.AppField name="name">{(f) => <f.TextField {...TEXT_FIELDS.name} />}</form.AppField>
        <PhoneNumberField
          entry={entry}
          label={t.crm.contacts.web.form.phone}
          hint={t.crm.contacts.web.form.phoneHint}
        />
        {CRM_HANDLE_CHANNELS.map((name) => (
          <form.AppField key={name} name={name}>
            {(f) => <f.TextField {...TEXT_FIELDS[name]} />}
          </form.AppField>
        ))}
      </FormDialog>
    </form.AppForm>
  );
}
