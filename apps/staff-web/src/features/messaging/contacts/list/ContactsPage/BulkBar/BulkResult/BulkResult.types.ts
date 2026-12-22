import type { BulkResultView } from '@/features/messaging/contacts/list/ContactsPage/BulkBar/BulkBar.types';

export interface BulkResultProps {
  result: BulkResultView;
  onDismiss: () => void;
}
