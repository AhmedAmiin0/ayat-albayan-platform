import type { CrmContactRow } from '@ab/shared';
import type { ContactRowView } from './ContactRow';

export interface ContactsTableProps {
  rows: readonly ContactRowView[];
  allPicked: boolean;
  onToggle: (row: CrmContactRow) => void;
  onToggleAll: () => void;
}
