import type { ContactsBase, ContactsSearch } from '@/features/messaging/contacts/api';

export interface ContactsPageProps {
  base: ContactsBase;
  /** The route search: filters, saved view and the keyset cursors walked. */
  search: ContactsSearch;
  onSearch: (next: ContactsSearch) => void;
}
