import type { ContactsBase } from '@/features/messaging/contacts/api';

export interface NameCellProps {
  base: ContactsBase;
  id: string;
  name: string;
  /** Only the last four digits: the list never shows a whole number. */
  line: string;
}
