import type { ContactsBase, ContactsSearch } from '@/features/messaging/contacts/api';

export interface ContactPageProps {
  base: ContactsBase;
  id: string;
  /** The list it was opened from: the way back shows it as it was left. */
  list?: ContactsSearch;
}
