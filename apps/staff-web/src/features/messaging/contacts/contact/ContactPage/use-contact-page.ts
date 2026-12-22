import { crmContactQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { contactCalls, useContactsOn } from '@/features/messaging/contacts/api';
import type { ContactPageProps } from './ContactPage.types';

/** One contact's read (contacts.read); a contact out of the viewer's reach answers 404. */
export function useContactPage({ id }: ContactPageProps) {
  const { can } = usePermissions();
  const readable = useContactsOn() && can('contacts.read');
  return {
    readable,
    detail: useQuery({ ...crmContactQuery(contactCalls, id), enabled: readable }),
  };
}
