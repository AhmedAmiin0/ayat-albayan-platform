import { router } from 'expo-router';
import { ListRow, t } from '@ab/mobile-kit';
import type { ContactsMoreRowProps } from './ContactsMoreRow.types';

/** The contacts entry of the More screen; the screen renders it only when contactsRowShown. */
export function ContactsMoreRow({ href }: ContactsMoreRowProps) {
  return <ListRow title={t.crm.contacts.common.title} onPress={() => router.push(href)} />;
}
