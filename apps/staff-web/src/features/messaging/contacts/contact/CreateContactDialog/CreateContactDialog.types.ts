import type { ContactsBase } from '@/features/messaging/contacts/api';

export interface CreateContactDialogProps {
  base: ContactsBase;
  onClose: () => void;
}
