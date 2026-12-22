import type { contactLink } from '@/features/messaging/contacts/api';

export interface NameCellProps {
  id: string;
  /** The contact's page, carrying the list it is opened from. */
  link: ReturnType<typeof contactLink>;
  name: string;
  /** Only the last four digits: the list never shows a whole number. */
  line: string;
}
