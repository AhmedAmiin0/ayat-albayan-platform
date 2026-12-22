import type { CrmContactDetail } from '@ab/shared';
import type { ContactsBase } from '@/features/messaging/contacts/api';

export interface ContactViewProps {
  base: ContactsBase;
  contact: CrmContactDetail;
}
