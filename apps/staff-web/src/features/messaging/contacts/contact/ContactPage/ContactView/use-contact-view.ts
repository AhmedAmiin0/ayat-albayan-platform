import { useState } from 'react';
import { useClock, usePermissions } from '@ab/web-kit';
import { contactsListLink } from '@/features/messaging/contacts/api';
import { contactView } from './contact-view.helpers';
import { chatLink } from '@/features/messaging/inbox';
import type { ContactViewProps } from './ContactView.types';

/** The contact as shown, its latest chat in today's inbox, and the edit dialog (contacts.edit). */
export function useContactView({ base, contact, list }: ContactViewProps) {
  const { can } = usePermissions();
  const [editing, setEditing] = useState(false);
  const view = contactView(contact, { base, clock: useClock() });
  const phone = view.chatPhone;
  return {
    view,
    back: contactsListLink(base, list),
    chat: phone === null ? null : chatLink(base, { phone, page: 1 }),
    editable: can('contacts.edit'),
    editing,
    openEdit: () => setEditing(true),
    closeEdit: () => setEditing(false),
  };
}
