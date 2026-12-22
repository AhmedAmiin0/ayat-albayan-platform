import { View } from 'react-native';
import { ErrorLine, Note, Section, space, t } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { ContactFieldsProps } from './ContactFields.types';
import { FieldEditor } from './FieldEditor';
import { useContactFields } from './use-contact-fields';

/** Each live custom field and its value; editable with contacts.edit. */
export function ContactFields(props: ContactFieldsProps) {
  const s = useContactFields(props);
  return (
    <Section title={t.crm.contacts.phone.fields.title}>
      <View testID="contact-fields" style={{ gap: space[2] }}>
        {s.rows.length === 0 ? <Note>{t.crm.contacts.phone.fields.none}</Note> : null}
        <ActionRows rows={s.rows} />
        {s.editor ? <FieldEditor {...s.editor} /> : null}
        {s.error ? <ErrorLine message={s.error} /> : null}
      </View>
    </Section>
  );
}
