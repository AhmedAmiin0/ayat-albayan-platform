import type { CrmContactDetail } from '@ab/shared';
import type { ContactsBase, ContactsSearch } from '@/features/messaging/contacts/api';

export interface ContactViewProps {
  base: ContactsBase;
  contact: CrmContactDetail;
  list: ContactsSearch;
}
