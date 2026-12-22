import { ListRow, t } from '@ab/mobile-kit';
import type { ContactsMoreRowProps } from './ContactsMoreRow.types';
import { useContactsMoreRow } from './use-contacts-more-row';

/** The contacts entry of the More screen; hidden while the contacts section is off. */
export function ContactsMoreRow(props: ContactsMoreRowProps) {
  const row = useContactsMoreRow(props);
  if (!row.shown) return null;
  return <ListRow title={t.crm.contacts.common.title} onPress={row.open} />;
}
