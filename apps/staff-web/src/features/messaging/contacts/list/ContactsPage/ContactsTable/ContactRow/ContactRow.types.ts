import type { CrmContactRow } from '@ab/shared';
import type { rowView } from '@/features/messaging/contacts/list/ContactsPage/contacts-page.helpers';

export type ContactRowView = ReturnType<typeof rowView>;

export interface ContactRowProps {
  view: ContactRowView;
  onToggle: (row: CrmContactRow) => void;
}
