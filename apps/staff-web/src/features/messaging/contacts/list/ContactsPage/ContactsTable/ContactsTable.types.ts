import type { CrmContactRow } from '@ab/shared';
import type { ContactsBase } from '@/features/messaging/contacts/api';
import type { ContactRowView } from './ContactRow';

export interface ContactsTableProps {
  base: ContactsBase;
  rows: readonly ContactRowView[];
  allPicked: boolean;
  onToggle: (row: CrmContactRow) => void;
  onToggleAll: () => void;
}
